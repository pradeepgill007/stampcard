const DAY = 86_400_000;

/** "2 days ago" / "vor 2 Tagen", "today" / "heute". */
export function ago(iso: string | undefined, lang: 'de' | 'en', never: string) {
  if (!iso) return never;
  const days = Math.round((new Date(iso).getTime() - Date.now()) / DAY);
  return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(days, 'day');
}

export function dateTime(iso: string, lang: 'de' | 'en') {
  return new Intl.DateTimeFormat(lang, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Berlin',
  }).format(new Date(iso));
}

export const isInactive = (iso: string | undefined, created: string) =>
  Date.now() - new Date(iso ?? created).getTime() > 30 * DAY;
