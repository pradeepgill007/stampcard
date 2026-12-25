import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { z } from 'zod';
import { Auth, setTemporaryPassword, temporaryPassword } from './auth.js';
import { findBurst } from './bursts.js';
import { cardEmail, deleteCard } from './cards.js';
import { appUrl, sendMail } from './mail.js';
import { stampsNeeded, type Card, type Event, type Session, type Shop } from './models.js';
import { cardHistory, ownerCard, searchCards, SearchQuery } from './owner.js';
import { ObjectIdParam, publicShop } from './shops.js';
import { deactivateCard, syncCard } from './wallet.js';

const BURST_DAYS = 30;

/** The admin's support view. Changes made here create no event. */
@Controller('admin')
@Auth('admin')
export class SupportController {
  constructor(
    @InjectModel('Shop') private shops: Model<Shop>,
    @InjectModel('Card') private cards: Model<Card>,
    @InjectModel('Event') private events: Model<Event>,
    @InjectModel('Session') private sessions: Model<Session>,
  ) {}

  private async shop(id: unknown) {
    const shop = await this.shops.findById(id);
    if (!shop) throw new NotFoundException();
    return shop;
  }

  private async card(id: string) {
    const card = await this.cards.findById(id);
    if (!card) throw new NotFoundException();
    return card;
  }

  /** Cards with many stamps within minutes, in the last 30 days. */
  private async bursts(filter: { shopId: Types.ObjectId; cardId?: Types.ObjectId }) {
    const since = new Date(Date.now() - BURST_DAYS * 86_400_000);
    const stamps = await this.events
      .find({ ...filter, type: 'stamp', undoneAt: null, createdAt: { $gte: since } }, { cardId: 1, createdAt: 1 })
      .sort({ createdAt: 1 })
      .lean();
    const byCard = new Map<string, Date[]>();
    for (const e of stamps) {
      const id = e.cardId.toString();
      byCard.set(id, [...(byCard.get(id) ?? []), e.createdAt]);
    }
    return [...byCard].flatMap(([cardId, times]) => {
      const burst = findBurst(times);
      return burst ? [{ cardId, ...burst }] : [];
    });
  }

  @Get('shops/:id/support')
  async overview(@Param('id', { schema: ObjectIdParam }) id: string) {
    const shop = await this.shop(id);
    const [customers, bursts] = await Promise.all([
      this.cards.countDocuments({ shopId: shop._id }),
      this.bursts({ shopId: shop._id }),
    ]);
    const cards = await this.cards.find({ _id: { $in: bursts.map((b) => b.cardId) } });
    return {
      shop: { ...publicShop(shop), ownerEmail: shop.ownerEmail, customers },
      unusual: bursts
        .sort((a, b) => b.at.getTime() - a.at.getTime())
        .flatMap(({ cardId, count, at }) => {
          const card = cards.find((c) => c._id.toString() === cardId);
          return card ? [{ card: ownerCard(card, shop), count, at }] : [];
        }),
    };
  }

  @Get('shops/:id/customers')
  async search(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Query('q', { schema: SearchQuery }) q: string,
  ) {
    const shop = await this.shop(id);
    return (await searchCards(this.cards, shop._id, q)).map((c) => ownerCard(c, shop));
  }

  /** The password is shown once; the admin passes it on. It isn't emailed. */
  @Post('shops/:id/reset-password')
  async resetPassword(@Param('id', { schema: ObjectIdParam }) id: string) {
    const password = temporaryPassword();
    await setTemporaryPassword(await this.shop(id), password, this.shops, this.sessions);
    return { password };
  }

  private async view(card: Card, shop: Shop) {
    const [history, bursts] = await Promise.all([
      cardHistory(this.events, card),
      this.bursts({ shopId: shop._id, cardId: card._id }),
    ]);
    return {
      shop: publicShop(shop),
      card: ownerCard(card, shop),
      link: appUrl(`/card/${card.token}`),
      history,
      unusual: bursts[0] ?? null,
    };
  }

  @Get('cards/:id')
  async get(@Param('id', { schema: ObjectIdParam }) id: string) {
    const card = await this.card(id);
    return this.view(card, await this.shop(card.shopId));
  }

  /** Corrects the stamp count. */
  @Patch('cards/:id')
  async setStamps(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Body({ schema: z.object({ stamps: z.number().int().min(0) }) }) { stamps }: { stamps: number },
  ) {
    const card = await this.card(id);
    const shop = await this.shop(card.shopId);
    if (stamps > stampsNeeded(shop)) throw new BadRequestException(['stamps: too many']);
    card.stamps = stamps;
    await card.save();
    syncCard(card, shop);
    return this.view(card, shop);
  }

  /** Emails the card link to the customer again. */
  @Post('cards/:id/resend')
  @HttpCode(204)
  async resend(@Param('id', { schema: ObjectIdParam }) id: string) {
    const card = await this.card(id);
    if (!card.email) throw new ConflictException({ code: 'no_email' });
    await sendMail({ to: card.email, ...cardEmail(card, await this.shop(card.shopId)) });
  }

  /**
   * Same customer with two cards at one shop: moves everything from the duplicate
   * to this card and deletes the duplicate. Its link and QR stop working.
   */
  @Post('cards/:id/merge')
  @HttpCode(200)
  async merge(
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Body({ schema: z.object({ duplicateId: ObjectIdParam }) }) { duplicateId }: { duplicateId: string },
  ) {
    const card = await this.card(id);
    const shop = await this.shop(card.shopId);
    if (card._id.equals(duplicateId)) throw new BadRequestException(['duplicateId: same card']);
    // Deleting first claims it (a double tap can't count it twice) and frees its phone and email.
    const other = await this.cards.findOneAndDelete({ _id: duplicateId, shopId: card.shopId });
    if (!other) throw new NotFoundException();

    const latest = (a?: Date | null, b?: Date | null) => (!a || (b && b > a) ? b : a) ?? undefined;
    card.stamps = Math.min(card.stamps + other.stamps, stampsNeeded(shop));
    card.rewards += other.rewards;
    card.name ||= other.name;
    card.phone ||= other.phone;
    card.email ||= other.email;
    card.lastVisitAt = latest(card.lastVisitAt, other.lastVisitAt);
    card.lastStampAt = latest(card.lastStampAt, other.lastStampAt);
    // Offers: agreed on either card counts, but so does having stopped them on either.
    card.optInAt ??= other.optInAt;
    card.unsubscribedAt ??= other.unsubscribedAt;
    const known = new Set(card.pushSubs.map((s) => s.endpoint));
    card.pushSubs.push(...other.pushSubs.filter((s) => !known.has(s.endpoint)));
    await card.save();
    await this.events.updateMany({ cardId: other._id }, { cardId: card._id });
    deactivateCard(other);
    syncCard(card, shop);
    return this.view(card, shop);
  }

  /** The customer asked for their data to be deleted. */
  @Delete('cards/:id')
  @HttpCode(204)
  async remove(@Param('id', { schema: ObjectIdParam }) id: string) {
    await deleteCard(await this.card(id), this.cards, this.events);
  }
}
