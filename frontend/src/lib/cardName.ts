import type { useT } from './i18n';
import type { OwnerCard } from './types';

type T = ReturnType<typeof useT>;

/** "482913" → "482 913" */
export const formatCardNumber = (n?: string) => (n ? `${n.slice(0, 3)} ${n.slice(3)}` : '');

/** What the owner sees as the customer's name: without one, the card number. */
export const ownerCardName = (c: OwnerCard, t: T) => c.name || `${t('card')} ${formatCardNumber(c.number)}`;

/** For lists: without a name, also the phone or email if there is one. */
export const ownerListName = (c: OwnerCard, t: T) =>
  [ownerCardName(c, t), !c.name && (c.phone ?? c.email)].filter(Boolean).join(' · ');

/** "Card number 482 913", only where the name doesn't already say it. */
export const ownerCardNumber = (c: OwnerCard, t: T) =>
  c.name && c.number ? `${t('cardNumber')} ${formatCardNumber(c.number)}` : undefined;
