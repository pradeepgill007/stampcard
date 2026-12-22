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
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { randomToken } from './auth.js';
import { appUrl, sendMail } from './mail.js';
import { stampsNeeded, type Card, type Event, type Shop } from './models.js';
import { normalizePhone } from './phone.js';
import { PushSub, pushKey } from './push.js';
import { deactivateCard, saveUrl, syncCard, walletAvailable } from './wallet.js';
import { ObjectIdParam, publicShop } from './shops.js';

const Lang = z.enum(['de', 'en']);
const Token = z.string().regex(/^[A-Za-z0-9_-]{32}$/);

const JoinBody = z
  .object({
    name: z.string().trim().min(1).max(80),
    phone: z.string().trim().max(30).optional().transform((v) => v || undefined),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .transform((v) => v || undefined)
      .pipe(z.string().email().optional()),
    lang: Lang,
    optIn: z.literal(true), // required to join (owner's decision, see design doc)
  })
  .refine((b) => b.phone || b.email, { message: 'phone or email required' });

export function publicCard(card: Card, shop: Shop) {
  return {
    name: card.name,
    stamps: card.stamps,
    rewards: card.rewards,
    rewardReady: card.stamps >= stampsNeeded(shop),
    scanCode: card.scanCode,
    lang: card.lang,
    hasEmail: !!card.email,
    optIn: !!card.optInAt,
    emailConfirmed: !!card.emailConfirmedAt,
    unsubscribed: !!card.unsubscribedAt,
    walletAvailable: walletAvailable(shop),
    pushKey, // VAPID public key; null = phone notifications are off on this server
    shop: publicShop(shop),
  };
}

const cardEmail = (card: Card, shop: Shop) => {
  const link = appUrl(`/card/${card.token}`);
  const confirm = `${link}?confirm=1`;
  const askConfirm = card.optInAt && !card.emailConfirmedAt;
  return card.lang === 'de'
    ? {
        subject: `Deine Stempelkarte bei ${shop.name}`,
        text: [
          `Hallo ${card.name},`,
          '',
          `hier ist deine digitale Stempelkarte bei ${shop.name}:`,
          link,
          '',
          ...(askConfirm
            ? [
                'Du möchtest Angebote per E-Mail erhalten. Bitte bestätige das hier:',
                confirm,
                '',
                'Ohne Bestätigung schicken wir dir keine Angebote.',
                '',
              ]
            : []),
          `Viele Grüße, ${shop.name}`,
        ].join('\n'),
      }
    : {
        subject: `Your stamp card at ${shop.name}`,
        text: [
          `Hi ${card.name},`,
          '',
          `here is your digital stamp card at ${shop.name}:`,
          link,
          '',
          ...(askConfirm
            ? [
                'You asked to get offers by email. Please confirm here:',
                confirm,
                '',
                "Without confirming, we won't send you offers.",
                '',
              ]
            : []),
          `Best regards, ${shop.name}`,
        ].join('\n'),
      };
};

@Controller()
export class CardsController {
  constructor(
    @InjectModel('Shop') private shops: Model<Shop>,
    @InjectModel('Card') private cards: Model<Card>,
    @InjectModel('Event') private events: Model<Event>,
  ) {}

  private async shopOr404(id: unknown) {
    const shop = await this.shops.findById(id);
    if (!shop) throw new NotFoundException();
    return shop;
  }

  private async cardOr404(token: string) {
    const card = await this.cards.findOne({ token });
    if (!card) throw new NotFoundException();
    return card;
  }

  @Post('shops/:id/join')
  async join(
    @Param('id', { schema: ObjectIdParam }) shopId: string,
    @Body({ schema: JoinBody }) body: z.infer<typeof JoinBody>,
  ) {
    const shop = await this.shopOr404(shopId);
    const phone = body.phone ? normalizePhone(body.phone) : undefined;
    if (phone === null) throw new BadRequestException(['phone: invalid']);

    // Don't hand out an existing card to whoever types its number/email.
    const existing = await this.cards.findOne({
      shopId,
      $or: [
        ...(phone ? [{ phone }] : []),
        ...(body.email ? [{ email: body.email }] : []),
      ],
    });
    if (existing) {
      throw new ConflictException({
        field: phone && existing.phone === phone ? 'phone' : 'email',
      });
    }

    const card = await this.cards.create({
      shopId,
      token: randomToken(),
      scanCode: randomToken(),
      name: body.name,
      phone,
      email: body.email,
      lang: body.lang,
      optInAt: body.optIn ? new Date() : undefined,
    });
    if (card.email) await sendMail({ to: card.email, ...cardEmail(card, shop) });
    return { token: card.token };
  }

  /** Email the card link again. Always 204, so it can't be used to probe emails. */
  @Post('shops/:id/recover')
  @HttpCode(204)
  async recover(
    @Param('id', { schema: ObjectIdParam }) shopId: string,
    @Body({ schema: z.object({ email: z.string().trim().toLowerCase().email() }) })
    { email }: { email: string },
  ) {
    const shop = await this.shopOr404(shopId);
    const card = await this.cards.findOne({ shopId, email });
    if (card) await sendMail({ to: email, ...cardEmail(card, shop) });
  }

  @Get('cards/:token')
  async get(@Param('token', { schema: Token }) token: string) {
    const card = await this.cardOr404(token);
    return publicCard(card, await this.shopOr404(card.shopId));
  }

  @Patch('cards/:token')
  @HttpCode(204)
  async setLang(
    @Param('token', { schema: Token }) token: string,
    @Body({ schema: z.object({ lang: Lang }) }) { lang }: { lang: 'de' | 'en' },
  ) {
    const card = await this.cards.findOneAndUpdate({ token }, { lang }, { new: true });
    if (!card) throw new NotFoundException();
    syncCard(card, await this.shopOr404(card.shopId)); // pass labels follow the language
  }

  @Get('cards/:token/wallet')
  async wallet(@Param('token', { schema: Token }) token: string) {
    const card = await this.cardOr404(token);
    const shop = await this.shopOr404(card.shopId);
    if (!walletAvailable(shop)) throw new NotFoundException();
    const url = await saveUrl(card, shop);
    if (!card.walletAt) {
      card.walletAt = new Date();
      await card.save();
    }
    return { url };
  }

  /** Double opt-in: the link in the join email lands here. */
  @Post('cards/:token/confirm-email')
  @HttpCode(204)
  async confirmEmail(@Param('token', { schema: Token }) token: string) {
    const card = await this.cardOr404(token);
    if (card.optInAt && card.email && !card.emailConfirmedAt) {
      card.emailConfirmedAt = new Date();
      await card.save();
    }
  }

  /** This phone turned on offer notifications (web push). */
  @Post('cards/:token/push')
  @HttpCode(204)
  async pushOn(
    @Param('token', { schema: Token }) token: string,
    @Body({ schema: PushSub }) sub: PushSub,
  ) {
    const card = await this.cardOr404(token);
    // Replace this phone's old entry; keep the 10 newest so a leaked link can't grow it forever.
    await this.cards.updateOne({ _id: card._id }, { $pull: { pushSubs: { endpoint: sub.endpoint } } });
    await this.cards.updateOne(
      { _id: card._id },
      { $push: { pushSubs: { $each: [sub], $slice: -10 } } },
    );
  }

  @Delete('cards/:token/push')
  @HttpCode(204)
  async pushOff(
    @Param('token', { schema: Token }) token: string,
    @Body({ schema: PushSub.pick({ endpoint: true }) }) { endpoint }: { endpoint: string },
  ) {
    await this.cards.updateOne({ token }, { $pull: { pushSubs: { endpoint } } });
  }

  /** Stops all offers (email, wallet and phone notifications). Also the target of one-click List-Unsubscribe. */
  @Post('cards/:token/unsubscribe')
  @HttpCode(204)
  async unsubscribe(@Param('token', { schema: Token }) token: string) {
    await this.cards.updateOne(
      { token, unsubscribedAt: null },
      { unsubscribedAt: new Date() },
    );
  }

  @Delete('cards/:token')
  @HttpCode(204)
  async remove(@Param('token', { schema: Token }) token: string) {
    const card = await this.cardOr404(token);
    await this.events.deleteMany({ cardId: card._id });
    await card.deleteOne();
    deactivateCard(card);
  }
}
