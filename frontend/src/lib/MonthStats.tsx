'use client';

import { useT } from './i18n';

export type Stats = { stamps: number; rewards: number; newCustomers: number; customers: number };

/** "This month: 12 stamps · 3 rewards · 5 new customers" (GET /owner/stats), on the owner's Customers and Offers screens. */
export function MonthStats({ stats }: { stats: Stats }) {
  const t = useT();
  return (
    <p className="rounded-lg bg-white p-4 text-sm shadow-sm">
      <span className="font-medium">{t('statsMonth')}:</span> {stats.stamps} {t('statStamps')} ·{' '}
      {stats.rewards} {t('statRewards')} · {stats.newCustomers} {t('statNew')}
    </p>
  );
}
