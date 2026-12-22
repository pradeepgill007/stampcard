import {
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { z } from 'zod';
import { Auth, ShopId } from './auth.js';
import { stampsNeeded, type Card, type Event, type Shop } from './models.js';
import { normalizePhone } from './phone.js';
import { ObjectIdParam, publicShop } from './shops.js';
import { syncCard } from './wallet.js';

export const STAMP_GAP_MS = 5_000;
export const UNDO_WINDOW_MS = 10 * 60_000;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function ownerCard(card: Card, shop: Shop, hasEvents?: boolean) {
  return {
    id: card._id.toString(),
    name: card.name,
    phone: card.phone,
    email: card.email,
    stamps: card.stamps,
    rewards: card.rewards,
    rewardReady: card.stamps >= stampsNeeded(shop),
    lastVisitAt: card.lastVisitAt,
    createdAt: (card as Card & { createdAt: Date }).createdAt,
    ...(hasEvents === undefined ? {} : { canCarryOver: !hasEvents }),
  };
}

@Controller('owner')
@Auth('owner')
export class OwnerController {
  constructor(
    @InjectModel('Shop') private shops: Model<Shop>,
    @InjectModel('Card') private cards: Model<Card>,
    @InjectModel('Event') private events: Model<Event>,
  ) {}

  private async shop(shopId: Types.ObjectId) {
    const shop = await this.shops.findById(shopId);
    if (!shop) throw new NotFoundException();
    return shop;
  }

  private async card(shopId: Types.ObjectId, id: string) {
    const card = await this.cards.findOne({ _id: id, shopId });
    if (!card) throw new NotFoundException();
    return card;
  }

  /** After a change: update the wallet pass, then return the owner's view. */
  private changed(card: Card, shop: Shop, lastEvent?: Event) {
    syncCard(card, shop);
    return this.view(card, shop, lastEvent);
  }

  private async view(card: Card, shop: Shop, lastEvent?: Event | null) {
    const hasEvents = !!(await this.events.exists({ cardId: card._id, undoneAt: null }));
    return {
      card: ownerCard(card, shop, hasEvents),
      lastEvent: lastEvent
        ? { id: lastEvent._id.toString(), type: lastEvent.type }
        : null,
    };
  }

  @Get('shop')
  async getShop(@ShopId() shopId: Types.ObjectId) {
    return publicShop(await this.shop(shopId));
  }

  // ponytail: returns every customer; paginate if a shop passes a few thousand.
  @Get('customers')
  async customers(@ShopId() shopId: Types.ObjectId) {
    const shop = await this.shop(shopId);
    const cards = await this.cards
      .find({ shopId })
      .sort({ lastVisitAt: -1, createdAt: -1 });
    return cards.map((c) => ownerCard(c, shop));
  }

  @Get('stats')
  async stats(@ShopId() shopId: Types.ObjectId) {
    const thisMonth = {
      $expr: {
        $gte: [
          '$createdAt',
          { $dateTrunc: { date: '$$NOW', unit: 'month', timezone: 'Europe/Berlin' } },
        ],
      },
    };
    const [stamps, rewards, newCustomers, customers] = await Promise.all([
      this.events.countDocuments({ shopId, type: 'stamp', undoneAt: null, ...thisMonth }),
      this.events.countDocuments({ shopId, type: 'reward', undoneAt: null, ...thisMonth }),
      this.cards.countDocuments({ shopId, ...thisMonth }),
      this.cards.countDocuments({ shopId }),
    ]);
    return { stamps, rewards, newCustomers, customers };
  }

  /** Card QR → card. A QR from another shop is simply not found. */
  @Get('scan/:code')
  async scan(
    @ShopId() shopId: Types.ObjectId,
    @Param('code', { schema: z.string().max(64) }) scanCode: string,
  ) {
    const card = await this.cards.findOne({ shopId, scanCode });
    if (!card) throw new NotFoundException();
    return this.view(card, await this.shop(shopId));
  }

  /** Backup: look up by phone or email. */
  @Get('search')
  async search(
    @ShopId() shopId: Types.ObjectId,
    @Query('q', { schema: z.string().trim().min(3).max(100) }) q: string,
  ) {
    const phone = normalizePhone(q);
    const or: object[] = [{ email: { $regex: escapeRegex(q.toLowerCase()) } }];
    if (phone) or.push({ phone: { $regex: escapeRegex(phone) } });
    const cards = await this.cards.find({ shopId, $or: or }).limit(10);
    const shop = await this.shop(shopId);
    return cards.map((c) => ownerCard(c, shop));
  }

  @Get('cards/:id')
  async get(
    @ShopId() shopId: Types.ObjectId,
    @Param('id', { schema: ObjectIdParam }) id: string,
  ) {
    const card = await this.card(shopId, id);
    const history = await this.events
      .find({ cardId: card._id })
      .sort({ createdAt: -1 })
      .limit(100);
    return {
      ...(await this.view(card, await this.shop(shopId))),
      history: history.map((e) => ({
        id: e._id.toString(),
        type: e.type,
        count: e.count,
        at: e.createdAt,
        undone: !!e.undoneAt,
      })),
    };
  }

  @Post('cards/:id/stamp')
  async stamp(
    @ShopId() shopId: Types.ObjectId,
    @Param('id', { schema: ObjectIdParam }) id: string,
  ) {
    const shop = await this.shop(shopId);
    const now = new Date();
    // One atomic update, so a double tap can't stamp twice.
    const card = await this.cards.findOneAndUpdate(
      {
        _id: id,
        shopId,
        stamps: { $lt: stampsNeeded(shop) },
        $or: [
          { lastStampAt: null },
          { lastStampAt: { $lte: new Date(now.getTime() - STAMP_GAP_MS) } },
        ],
      },
      { $inc: { stamps: 1 }, lastStampAt: now, lastVisitAt: now },
      { new: true },
    );
    if (!card) {
      const current = await this.card(shopId, id);
      if (current.stamps >= stampsNeeded(shop)) {
        throw new ConflictException({ code: 'reward_ready' });
      }
      const waitMs =
        current.lastStampAt!.getTime() + STAMP_GAP_MS - now.getTime();
      throw new ConflictException({
        code: 'too_soon',
        seconds: Math.ceil(waitMs / 1000),
      });
    }
    const event = await this.events.create({ shopId, cardId: card._id, type: 'stamp' });
    return this.changed(card, shop, event);
  }

  @Post('cards/:id/reward')
  async reward(
    @ShopId() shopId: Types.ObjectId,
    @Param('id', { schema: ObjectIdParam }) id: string,
  ) {
    const shop = await this.shop(shopId);
    const before = await this.cards.findOneAndUpdate(
      { _id: id, shopId, stamps: { $gte: stampsNeeded(shop) } },
      { stamps: 0, $inc: { rewards: 1 }, lastVisitAt: new Date() },
    );
    if (!before) {
      await this.card(shopId, id); // 404 if not ours
      throw new ConflictException({ code: 'not_full' });
    }
    const event = await this.events.create({
      shopId,
      cardId: before._id,
      type: 'reward',
      count: before.stamps,
    });
    return this.changed((await this.cards.findById(id))!, shop, event);
  }

  /** Paper card carried over: once, on a card that has never been stamped. */
  @Post('cards/:id/carryover')
  async carryover(
    @ShopId() shopId: Types.ObjectId,
    @Param('id', { schema: ObjectIdParam }) id: string,
    @Body({ schema: z.object({ count: z.number().int().min(1) }) })
    { count }: { count: number },
  ) {
    const shop = await this.shop(shopId);
    if (count > shop.slots - 1) throw new ConflictException({ code: 'too_many' });
    const card = await this.card(shopId, id);
    if (await this.events.exists({ cardId: card._id, undoneAt: null })) {
      throw new ConflictException({ code: 'already_used' });
    }
    card.stamps = count;
    await card.save();
    const event = await this.events.create({
      shopId,
      cardId: card._id,
      type: 'carryover',
      count,
    });
    return this.changed(card, shop, event);
  }

  /** Undo the card's latest action, within 10 minutes. */
  @Post('events/:id/undo')
  async undo(
    @ShopId() shopId: Types.ObjectId,
    @Param('id', { schema: ObjectIdParam }) id: string,
  ) {
    const event = await this.events.findOne({ _id: id, shopId });
    if (!event) throw new NotFoundException();
    const latest = await this.events
      .findOne({ cardId: event.cardId, undoneAt: null })
      .sort({ createdAt: -1 });
    if (
      event.undoneAt ||
      !latest?._id.equals(event._id) ||
      Date.now() - event.createdAt.getTime() > UNDO_WINDOW_MS
    ) {
      throw new ConflictException({ code: 'cannot_undo' });
    }

    const card = await this.card(shopId, event.cardId.toString());
    if (event.type === 'stamp') {
      card.stamps = Math.max(0, card.stamps - 1);
      card.lastStampAt = undefined; // allow stamping the right customer again
    } else if (event.type === 'reward') {
      card.stamps = event.count;
      card.rewards = Math.max(0, card.rewards - 1);
    } else {
      card.stamps = 0;
    }
    await card.save();
    event.undoneAt = new Date();
    await event.save();
    return this.changed(card, await this.shop(shopId));
  }

  /** Phone-only customer lost their link: the owner shows it as a QR. */
  @Get('cards/:id/link')
  async link(
    @ShopId() shopId: Types.ObjectId,
    @Param('id', { schema: ObjectIdParam }) id: string,
  ) {
    const card = await this.card(shopId, id);
    return { token: card.token };
  }
}
