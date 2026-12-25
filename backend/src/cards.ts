import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  OnModuleInit,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { randomToken } from './auth.js';
import { newCardNumber } from './card-number.js';
import { appUrl, sendMail } from './mail.js';
import { stampsNeeded, type Card, type Event, type Shop } from './models.js';
import { normalizePhone } from './phone.js';
import { PushSub, pushKey } from './push.js';
import { deactivateCard, saveUrl, syncCard, walletAvailable } from './wallet.js';
import { isDuplicate, ObjectIdParam, publicShop } from './shops.js';

const Lang = z.enum(['de', 'en']);
const Token = z.string().regex(/^[A-Za-z0-9_-]{32}$/);

/**
 * Two ways to join: with no details at all (the "Add to Google Wallet" / "Get my
 * card" button), or with the create-account form: phone or email, name optional,
 * offers accepted (owner's decision, see design doc).
 */
export const JoinBody = z
  .object({
    name: z.string().trim().max(80).optional().transform((v) => v || undefined),
    phone: z.string().trim().max(30).optional().transform((v) => v || undefined),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .transform((v) => v || undefined)
      .pipe(z.string().email().optional()),
    lang: Lang,
    optIn: z.boolean().default(false),
  })
  .refine((b) => b.phone || b.email || !(b.name || b.optIn), { message: 'phone or email required' })
  .refine((b) => b.optIn || !(b.phone || b.email), { message: 'optIn required' });

export function publicCard(card: Card, shop: Shop) {
  return {
    number: card.number,
    name: card.name,
    stamps: card.stamps,
    rewards: card.rewards,
    rewardReady: card.stamps >= stampsNeeded(shop),
    scanCode: card.scanCode,
    lang: card.lang,
    hasEmail: !!card.email,
    hasPhone: !!card.phone,
    optIn: !!card.optInAt,
    unsubscribed: !!card.unsubscribedAt,
    walletAvailable: walletAvailable(shop),
    pushKey, // VAPID public key; null = phone notifications are off on this server
    shop: publicShop(shop),
  };
}

export const cardEmail = (card: Card, shop: Shop) => {
  const link = appUrl(`/card/${card.token}`);
  return card.lang === 'de'
    ? {
        subject: `Deine Stempelkarte bei ${shop.name}`,
        text: [
          card.name ? `Hallo ${card.name},` : 'Hallo,',
          '',
          `hier ist deine digitale Stempelkarte bei ${shop.name}:`,
          link,
          '',
          `Viele Grüße, ${shop.name}`,
        ].join('\n'),
      }
    : {
        subject: `Your stamp card at ${shop.name}`,
        text: [
          card.name ? `Hi ${card.name},` : 'Hi,',
          '',
          `here is your digital stamp card at ${shop.name}:`,
          link,
          '',
          `Best regards, ${shop.name}`,
        ].join('\n'),
      };
};

/** Removes everything stored about a customer at this shop. */
export async function deleteCard(card: Card, cards: Model<Card>, events: Model<Event>) {
  await events.deleteMany({ cardId: card._id });
  await cards.deleteOne({ _id: card._id });
  deactivateCard(card);
}

/** Runs `save` with a fresh card number; tries another one if the shop already uses it. */
async function withNewNumber<T>(save: (number: string) => Promise<T>): Promise<T> {
  for (let tries = 1; ; tries++) {
    try {
      return await save(newCardNumber());
    } catch (e) {
      const taken = isDuplicate(e) && 'number' in ((e as { keyPattern?: object }).keyPattern ?? {});
      if (!taken || tries === 10) throw e;
    }
  }
}

@Controller()
export class CardsController implements OnModuleInit {
  constructor(
    @InjectModel('Shop') private shops: Model<Shop>,
    @InjectModel('Card') private cards: Model<Card>,
    @InjectModel('Event') private events: Model<Event>,
  ) {}

  /** Cards made before card numbers existed get one at startup. */
  async onModuleInit() {
    await this.cards.init(); // the unique index must be there first
    for await (const card of this.cards.find({ number: null })) {
      await withNewNumber((number) => this.cards.updateOne({ _id: card._id, number: null }, { number }));
    }
  }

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
    const contact = [...(phone ? [{ phone }] : []), ...(body.email ? [{ email: body.email }] : [])];
    const existing = contact.length ? await this.cards.findOne({ shopId, $or: contact }) : null;
    if (existing) {
      throw new ConflictException({
        field: phone && existing.phone === phone ? 'phone' : 'email',
      });
    }

    const card = await withNewNumber((number) =>
      this.cards.create({
        shopId,
        token: randomToken(),
        scanCode: randomToken(),
        number,
        name: body.name,
        phone,
        email: body.email,
        lang: body.lang,
        optInAt: body.optIn ? new Date() : undefined,
      }),
    );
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

  /** A customer who joined without details adds a phone number, so the shop can find the card. */
  @Post('cards/:token/phone')
  @HttpCode(204)
  async addPhone(
    @Param('token', { schema: Token }) token: string,
    @Body({ schema: z.object({ phone: z.string().trim().max(30) }) }) body: { phone: string },
  ) {
    const phone = normalizePhone(body.phone);
    if (!phone) throw new BadRequestException(['phone: invalid']);
    const card = await this.cardOr404(token);
    try {
      const { matchedCount } = await this.cards.updateOne(
        { _id: card._id, phone: null, email: null },
        { phone },
      );
      if (!matchedCount) throw new ConflictException({ code: 'has_contact' });
    } catch (e) {
      if (isDuplicate(e)) throw new ConflictException({ field: 'phone' });
      throw e;
    }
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

  /** Stops all offers (wallet and phone notifications). */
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
    await deleteCard(card, this.cards, this.events);
  }
}
