export type Look = { body: string; ink: string; muted: string; font: string };

/** A master card, as GET /api/templates lists it. */
export type Template = Look & {
  key: string;
  name: { de: string; en: string };
  defaults: { color: string; stampIcon: string; rewardIcon: string };
};

export type Shop = {
  id: string;
  name: string;
  color: string;
  slots: number;
  reward: string;
  stampShape: 'circle' | 'square' | 'rounded';
  stampIcon: string;
  logoStamp: boolean; // stamps show the logo instead of stampIcon
  rewardIcon: string;
  template: string;
  look: Look;
  stripVersion: string;
  hasLogo: boolean;
  walletAvailable: boolean; // Google Wallet is set up and the shop has a logo
  joinUrl: string;
  ownerEmail?: string;
  customers?: number; // only in the admin list
};

export type CustomerCard = {
  number?: string;
  name?: string;
  stamps: number;
  rewards: number;
  rewardReady: boolean;
  scanCode: string;
  lang: 'de' | 'en';
  hasEmail: boolean;
  hasPhone: boolean;
  optIn: boolean;
  unsubscribed: boolean;
  walletAvailable: boolean;
  pushKey: string | null; // null: phone notifications are off on this server
  shop: Shop;
};

export type OwnerCard = {
  id: string;
  number?: string;
  name?: string;
  phone?: string;
  email?: string;
  stamps: number;
  rewards: number;
  rewardReady: boolean;
  lastVisitAt?: string;
  createdAt: string;
};

export type CardView = {
  card: OwnerCard;
  lastEvent: { id: string; type: 'stamp' | 'reward' | 'carryover' } | null;
};
