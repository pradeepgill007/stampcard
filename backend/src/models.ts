import { Schema, Types, type InferSchemaType } from 'mongoose';

export const ShopSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    color: { type: String, required: true, default: '#1976d2' },
    slots: { type: Number, required: true, min: 4, max: 18 },
    reward: { type: String, required: true, trim: true },
    stampShape: {
      type: String,
      enum: ['circle', 'square', 'rounded'],
      default: 'circle',
    },
    // Icon keys (e.g. 'coffee'); the frontend maps them to emojis. '' = none.
    stampIcon: { type: String, default: '' },
    rewardIcon: { type: String, default: '' }, // shown on the last slot
    template: { type: String, default: '' }, // master card key (templates.ts); '' = plain
    logo: { data: Buffer, contentType: String },
    ownerEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    ownerPasswordHash: { type: String, required: true },
  },
  { timestamps: true },
);
export type Shop = InferSchemaType<typeof ShopSchema> & { _id: Types.ObjectId };

/** The last slot is the reward, so the reward unlocks one stamp before the card is full. */
export const stampsNeeded = (shop: { slots: number }) => shop.slots - 1;

// One customer at one shop. A customer at two shops has two cards.
export const CardSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, required: true, index: true },
    // token: secret in the customer's card link. scanCode: shown as QR for the
    // owner to scan; a photo of it can't open or delete the card.
    token: { type: String, required: true, unique: true },
    scanCode: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    phone: String, // E.164
    email: { type: String, lowercase: true, trim: true },
    lang: { type: String, enum: ['de', 'en'], default: 'de' },
    stamps: { type: Number, default: 0 },
    rewards: { type: Number, default: 0 },
    lastVisitAt: Date,
    lastStampAt: Date, // for the gap between stamps (STAMP_GAP_MS)
    optInAt: Date, // marketing consent, ticked at join
    emailConfirmedAt: Date, // double opt-in
    unsubscribedAt: Date,
    walletAt: Date, // Google Wallet pass created
    walletNotifiedAt: Date, // last offer notification on the pass
    // Web push: one per phone/browser that turned on offer notifications.
    pushSubs: {
      type: [{ _id: false, endpoint: String, keys: { p256dh: String, auth: String } }],
      default: [],
    },
  },
  { timestamps: true },
);
CardSchema.index(
  { shopId: 1, phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' } } },
);
CardSchema.index(
  { shopId: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } },
);
export type Card = InferSchemaType<typeof CardSchema> & { _id: Types.ObjectId };

export const EventSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, required: true },
    cardId: { type: Schema.Types.ObjectId, required: true, index: true },
    type: { type: String, enum: ['stamp', 'reward', 'carryover'], required: true },
    // stamp: 1. reward: stamps on the card before reset. carryover: paper-card import (feature removed; kept so old history still loads).
    count: { type: Number, default: 1 },
    undoneAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
EventSchema.index({ shopId: 1, createdAt: -1 });
export type Event = InferSchemaType<typeof EventSchema> & {
  _id: Types.ObjectId;
  createdAt: Date;
};

export const OfferSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, required: true, index: true },
    message: { type: String, required: true },
    audience: { type: String, enum: ['all', 'inactive'], required: true },
    emailCount: { type: Number, default: 0 },
    walletCount: { type: Number, default: 0 },
    pushCount: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
export type Offer = InferSchemaType<typeof OfferSchema> & {
  _id: Types.ObjectId;
  createdAt: Date;
};

// Offer emails waiting to go out (Gmail allows ~500/day).
export const OutboxSchema = new Schema(
  {
    to: { type: String, required: true },
    subject: { type: String, required: true },
    text: { type: String, required: true },
    headers: { type: Map, of: String },
    sentAt: { type: Date, expires: '7d' }, // sent mails kept a week for the daily count
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
export type Outbox = InferSchemaType<typeof OutboxSchema>;

export const SessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  role: { type: String, enum: ['admin', 'owner'], required: true },
  shopId: Schema.Types.ObjectId,
  expiresAt: { type: Date, required: true, expires: 0 },
});
export type Session = InferSchemaType<typeof SessionSchema>;

export const models = [
  { name: 'Shop', schema: ShopSchema },
  { name: 'Card', schema: CardSchema },
  { name: 'Event', schema: EventSchema },
  { name: 'Session', schema: SessionSchema },
  { name: 'Offer', schema: OfferSchema },
  { name: 'Outbox', schema: OutboxSchema },
];
