export type Shop = {
  id: string;
  name: string;
  color: string;
  slots: number;
  reward: string;
  stampShape: 'circle' | 'square' | 'rounded';
  stampIcon: string;
  rewardIcon: string;
  hasLogo: boolean;
  joinUrl: string;
  ownerEmail?: string;
};

export type CustomerCard = {
  name: string;
  stamps: number;
  rewards: number;
  rewardReady: boolean;
  scanCode: string;
  lang: 'de' | 'en';
  hasEmail: boolean;
  optIn: boolean;
  emailConfirmed: boolean;
  unsubscribed: boolean;
  walletAvailable: boolean;
  shop: Shop;
};

export type OwnerCard = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  stamps: number;
  rewards: number;
  rewardReady: boolean;
  lastVisitAt?: string;
  createdAt: string;
  canCarryOver?: boolean;
};

export type CardView = {
  card: OwnerCard;
  lastEvent: { id: string; type: 'stamp' | 'reward' | 'carryover' } | null;
};
