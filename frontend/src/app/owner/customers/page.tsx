'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLang, useT } from '@/lib/i18n';
import { ago, isInactive } from '@/lib/time';
import type { OwnerCard, Shop } from '@/lib/types';
import { stampsNeeded } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

type Stats = { stamps: number; rewards: number; newCustomers: number; customers: number };

export default function CustomersPage() {
  const t = useT();
  const { lang } = useLang();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const { data: cards } = useApi<OwnerCard[]>('/owner/customers');
  const { data: stats } = useApi<Stats>('/owner/stats');
  const [onlyInactive, setOnlyInactive] = useState(false);

  if (!shop || !cards || !stats) return null;
  const shown = onlyInactive ? cards.filter((c) => isInactive(c.lastVisitAt, c.createdAt)) : cards;

  return (
    <main className="flex flex-col gap-4">
      <p className="rounded-lg bg-white p-4 text-sm shadow-sm">
        <span className="font-medium">{t('statsMonth')}:</span> {stats.stamps} {t('statStamps')} ·{' '}
        {stats.rewards} {t('statRewards')} · {stats.newCustomers} {t('statNew')}
      </p>
      <div className="flex gap-2 text-sm">
        <button type="button" aria-pressed={!onlyInactive} onClick={() => setOnlyInactive(false)}
          className={!onlyInactive ? 'btn' : 'btn-secondary'}>
          {t('allCustomers')} ({stats.customers})
        </button>
        <button type="button" aria-pressed={onlyInactive} onClick={() => setOnlyInactive(true)}
          className={onlyInactive ? 'btn' : 'btn-secondary'}>
          {t('inactive30')}
        </button>
        <Link href={`/join/${shop.id}?owner=1`} className="btn ml-auto">
          + {t('addCustomer')}
        </Link>
      </div>
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {shown.length === 0 && <li className="p-3">{t('noResults')}</li>}
        {shown.map((c) => (
          <li key={c.id}>
            <Link href={`/owner/customers/${c.id}`} className="flex items-center gap-3 p-3">
              <span className="flex-1 font-medium">{c.name}</span>
              <span className="text-sm" style={{ color: shop.color }}>
                {c.rewardReady ? '🎁' : `${c.stamps}/${stampsNeeded(shop)}`}
              </span>
              <span className="w-28 text-right text-sm text-zinc-600">
                {ago(c.lastVisitAt, lang, t('never'))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
