import {
  Body,
  Controller,
  Get,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Post,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { z } from 'zod';
import { Auth, ShopId } from './auth.js';
import { appUrl, sendMail } from './mail.js';
import type { Card, Offer, Outbox, Shop } from './models.js';
import type { PushSub } from './push.js';
import { push, pushKey } from './push.js';
import { sendMessage, walletEnabled } from './wallet.js';

// Gmail allows ~500 mails/day per account. Offers get 400; the rest is left
// for join, confirmation and link mails, which are sent straight away.
export const OFFER_MAILS_PER_DAY = 400;
const BATCH = 20;
const TICK_MS = 60_000;
const INACTIVE_DAYS = 30;
// ponytail: Google's docs don't state a per-pass notification limit; we notify
// at most once a day per pass and show further offers silently.
const WALLET_NOTIFY_GAP_MS = 86_400_000;

const OfferBody = z.object({
  message: z.string().trim().min(1).max(1000),
  audience: z.enum(['all', 'inactive']),
});

/** Customers who may get marketing, optionally only those not seen for 30+ days. */
export function audienceFilter(shopId: Types.ObjectId, audience: 'all' | 'inactive') {
  const cutoff = new Date(Date.now() - INACTIVE_DAYS * 86_400_000);
  return {
    shopId,
    optInAt: { $ne: null },
    unsubscribedAt: null,
    ...(audience === 'inactive'
      ? {
          $or: [
            { lastVisitAt: { $lt: cutoff } },
            { lastVisitAt: null, createdAt: { $lt: cutoff } },
          ],
        }
      : {}),
  };
}

export function offerMail(card: Card, shop: Shop, message: string) {
  const cardLink = appUrl(`/card/${card.token}`);
  const unsubscribePage = `${cardLink}?unsubscribe=1`;
  const oneClick = appUrl(`/api/cards/${card.token}/unsubscribe`);
  const de = card.lang === 'de';
  return {
    to: card.email!,
    subject: de ? `Angebot von ${shop.name}` : `Offer from ${shop.name}`,
    text: [
      message,
      '',
      '—',
      de ? `Deine Stempelkarte: ${cardLink}` : `Your stamp card: ${cardLink}`,
      de
        ? `Keine Angebote mehr erhalten: ${unsubscribePage}`
        : `Stop getting offers: ${unsubscribePage}`,
    ].join('\n'),
    headers: {
      'List-Unsubscribe': `<${oneClick}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

@Controller('owner/offers')
@Auth('owner')
export class OffersController {
  private log = new Logger('Offers');

  constructor(
    @InjectModel('Shop') private shops: Model<Shop>,
    @InjectModel('Card') private cards: Model<Card>,
    @InjectModel('Offer') private offers: Model<Offer>,
    @InjectModel('Outbox') private outbox: Model<Outbox>,
  ) {}

  /** Puts the offer on each pass, one after another, in the background. */
  private async sendToWallets(cards: Card[], shop: Shop, message: string) {
    for (const card of cards) {
      const notify =
        !card.walletNotifiedAt ||
        Date.now() - card.walletNotifiedAt.getTime() > WALLET_NOTIFY_GAP_MS;
      try {
        await sendMessage(card, shop.name, message, notify);
        if (notify) {
          await this.cards.updateOne({ _id: card._id }, { walletNotifiedAt: new Date() });
        }
      } catch (e) {
        this.log.error(`wallet offer to ${card._id.toString()}: ${String(e)}`);
      }
    }
  }

  /** Phone notifications (web push), in the background. Drops subscriptions the phone gave up. */
  private async sendToPhones(cards: Card[], shop: Shop, message: string) {
    for (const card of cards) {
      for (const sub of card.pushSubs) {
        try {
          const res = await push(sub as PushSub, {
            title: shop.name,
            body: message,
            url: appUrl(`/card/${card.token}`),
            icon: shop.logo?.data ? appUrl(`/api/shops/${shop._id.toString()}/logo`) : undefined,
          });
          if (res === 'gone') {
            await this.cards.updateOne({ _id: card._id }, { $pull: { pushSubs: { endpoint: sub.endpoint } } });
          }
        } catch (e) {
          this.log.error(`push offer to ${card._id.toString()}: ${String(e)}`);
        }
      }
    }
  }

  @Get()
  async list(@ShopId() shopId: Types.ObjectId) {
    const offers = await this.offers.find({ shopId }).sort({ createdAt: -1 }).limit(50);
    return offers.map((o) => ({
      id: o._id.toString(),
      message: o.message,
      audience: o.audience,
      emailCount: o.emailCount,
      walletCount: o.walletCount,
      pushCount: o.pushCount,
      createdAt: o.createdAt,
    }));
  }

  /** How many customers each audience would reach, before sending. */
  @Get('reach')
  async reach(@ShopId() shopId: Types.ObjectId) {
    const count = (audience: 'all' | 'inactive') =>
      this.cards.countDocuments({
        ...audienceFilter(shopId, audience),
        email: { $ne: null },
        emailConfirmedAt: { $ne: null },
      });
    const [all, inactive] = await Promise.all([count('all'), count('inactive')]);
    return { all, inactive };
  }

  @Post()
  async send(
    @ShopId() shopId: Types.ObjectId,
    @Body({ schema: OfferBody }) body: z.infer<typeof OfferBody>,
  ) {
    const shop = (await this.shops.findById(shopId))!;
    const emailCards = await this.cards.find({
      ...audienceFilter(shopId, body.audience),
      email: { $ne: null },
      emailConfirmedAt: { $ne: null }, // double opt-in
    });
    if (emailCards.length) {
      await this.outbox.insertMany(
        emailCards.map((c) => offerMail(c, shop, body.message)),
      );
    }
    const walletCards = walletEnabled
      ? await this.cards.find({
          ...audienceFilter(shopId, body.audience),
          walletAt: { $ne: null },
        })
      : [];
    void this.sendToWallets(walletCards, shop, body.message);
    const pushCards = pushKey
      ? await this.cards.find({
          ...audienceFilter(shopId, body.audience),
          'pushSubs.0': { $exists: true },
        })
      : [];
    void this.sendToPhones(pushCards, shop, body.message);

    const offer = await this.offers.create({
      shopId,
      ...body,
      emailCount: emailCards.length,
      walletCount: walletCards.length,
      pushCount: pushCards.length,
    });
    return {
      id: offer._id.toString(),
      emailCount: emailCards.length,
      walletCount: walletCards.length,
      pushCount: pushCards.length,
    };
  }
}

/**
 * Sends queued offer mails, at most OFFER_MAILS_PER_DAY in any 24 hours.
 * ponytail: setInterval in the API process; it pauses while Render's free
 * instance sleeps and catches up when it wakes. Use a real queue if that matters.
 */
@Injectable()
export class OutboxSender implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private running = false;
  private log = new Logger('Outbox');

  constructor(@InjectModel('Outbox') private outbox: Model<Outbox>) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), TICK_MS);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async tick() {
    if (this.running) return;
    this.running = true;
    try {
      const sentToday = await this.outbox.countDocuments({
        sentAt: { $gte: new Date(Date.now() - 86_400_000) },
      });
      const budget = Math.min(BATCH, OFFER_MAILS_PER_DAY - sentToday);
      if (budget <= 0) return;
      const batch = await this.outbox
        .find({ sentAt: null })
        .sort({ createdAt: 1 })
        .limit(budget);
      for (const mail of batch) {
        await sendMail({
          to: mail.to,
          subject: mail.subject,
          text: mail.text,
          headers: Object.fromEntries(mail.headers ?? []),
        });
        mail.sentAt = new Date();
        await mail.save();
      }
    } catch (e) {
      this.log.error(e);
    } finally {
      this.running = false;
    }
  }
}
