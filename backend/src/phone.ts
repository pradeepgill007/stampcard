/**
 * Normalise a phone number to E.164, assuming Germany (+49) when no country
 * code is given. Returns null if it doesn't look like a phone number.
 */
export function normalizePhone(input: string): string | null {
  let s = input.replace(/[\s\-/().]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  else if (s.startsWith('0')) s = `+49${s.slice(1)}`;
  else if (!s.startsWith('+')) s = `+49${s}`;
  return /^\+[1-9]\d{6,14}$/.test(s) ? s : null;
}
