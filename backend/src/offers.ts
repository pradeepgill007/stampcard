import { Body, Controller, Get, Logger, Post } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { z } from 'zod';
import { Auth, ShopId } from './auth.js';
import { appUrl } from './mail.js';
import type { Card, Offer, Shop } from './models.js';
import type { PushSub } from './push.js';
import { push, pushKey } from './push.js';
import { sendMessage, walletEnabled } from './wallet.js';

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

@Controller('owner/offers')
@Auth('owner')
export class OffersController {
  private log = new Logger('Offers');

  constructor(
    @InjectModel('Shop') private shops: Model<Shop>,
    @InjectModel('Card') private cards: Model<Card>,
    @InjectModel('Offer') private offers: Model<Offer>,
  ) {}

  /** Who gets the offer: wallet passes and phones with notifications on. */
  private recipients(shopId: Types.ObjectId, audience: 'all' | 'inactive', channel: 'wallet' | 'push') {
    if (channel === 'wallet' ? !walletEnabled : !pushKey) return [];
    return this.cards.find({
      ...audienceFilter(shopId, audience),
      ...(channel === 'wallet' ? { walletAt: { $ne: null } } : { 'pushSubs.0': { $exists: true } }),
    });
  }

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
      // Older offers only stored per-channel counts; their sum may count a customer twice.
      customers: o.customerCount ?? o.walletCount + o.pushCount,
      createdAt: o.createdAt,
    }));
  }

  /** How many customers each audience would reach, before sending. */
  @Get('reach')
  async reach(@ShopId() shopId: Types.ObjectId) {
    const reachable = [
      ...(walletEnabled ? [{ walletAt: { $ne: null } }] : []),
      ...(pushKey ? [{ 'pushSubs.0': { $exists: true } }] : []),
    ];
    const count = (audience: 'all' | 'inactive') =>
      reachable.length
        ? this.cards.countDocuments({ $and: [audienceFilter(shopId, audience), { $or: reachable }] })
        : 0;
    const [all, inactive] = await Promise.all([count('all'), count('inactive')]);
    return { all, inactive };
  }

  @Post()
  async send(
    @ShopId() shopId: Types.ObjectId,
    @Body({ schema: OfferBody }) body: z.infer<typeof OfferBody>,
  ) {
    const shop = (await this.shops.findById(shopId))!;
    const [walletCards, pushCards] = await Promise.all([
      this.recipients(shopId, body.audience, 'wallet'),
      this.recipients(shopId, body.audience, 'push'),
    ]);
    void this.sendToWallets(walletCards, shop, body.message);
    void this.sendToPhones(pushCards, shop, body.message);

    // A customer with both a wallet pass and notifications counts once.
    const customers = new Set([...walletCards, ...pushCards].map((c) => c._id.toString())).size;
    const offer = await this.offers.create({
      shopId,
      ...body,
      walletCount: walletCards.length,
      pushCount: pushCards.length,
      customerCount: customers,
    });
    return { id: offer._id.toString(), customers };
  }
}
