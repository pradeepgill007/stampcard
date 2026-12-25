/** Same rule as normalizePhone in backend/src/phone.ts. */
export function validPhone(input: string) {
  // "+49 (0)151": the 0 in brackets is only dialled inside the country.
  let s = input.trim().replace(/^((?:\+|00)[\d\s]+)\(0\)/, '$1').replace(/[\s\-/().]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  else if (s.startsWith('0')) s = `+49${s.slice(1)}`;
  else if (!s.startsWith('+')) s = `+49${s}`;
  s = s.replace(/^\+490+/, '+49'); // "+49 0151": no German number has a 0 after +49
  return /^\+[1-9]\d{6,14}$/.test(s);
}
