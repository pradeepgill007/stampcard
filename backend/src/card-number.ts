import { randomInt } from 'node:crypto';

/**
 * Short number on every card, unique within its shop. The owner can type it to
 * find a customer who gave no name, phone or email. It only identifies the card;
 * opening one still needs the secret token.
 */
export const newCardNumber = () => String(randomInt(100_000, 1_000_000));

/** "482 913" → "482913"; null if it isn't a card number. */
export function parseCardNumber(input: string): string | null {
  const s = input.replace(/\s/g, '');
  return /^\d{6}$/.test(s) ? s : null;
}

/** "482913" → "482 913", as customers and owners see it. */
export const formatCardNumber = (n: string) => `${n.slice(0, 3)} ${n.slice(3)}`;
