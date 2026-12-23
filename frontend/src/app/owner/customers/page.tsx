'use client';

import Link from 'next/link';
import { useLang, useT } from '@/lib/i18n';
import { ago } from '@/lib/time';
import type { OwnerCard, Shop } from '@/lib/types';
import { stampsNeeded } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

export default function CustomersPage() {
  const t = useT();
  const { lang } = useLang();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const { data: cards } = useApi<OwnerCard[]>('/owner/customers');

  if (!shop || !cards) return null;

  return (
    <main className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {cards.length === 0 && <li className="p-3">{t('noResults')}</li>}
        {cards.map((c) => (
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
