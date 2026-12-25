'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { ownerListName } from '@/lib/cardName';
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

  const [results, setResults] = useState<OwnerCard[] | null>(null);

  // An empty search shows everyone again.
  async function search(form: FormData) {
    const q = String(form.get('q')).trim();
    setResults(q ? await api<OwnerCard[]>(`/owner/search?q=${encodeURIComponent(q)}`) : null);
  }

  if (!shop || !cards) return null;
  const shown = results ?? cards;

  return (
    <main className="flex flex-col gap-4">
      <form action={search} className="flex gap-2">
        <input name="q" type="search" minLength={3} placeholder={t('searchPlaceholder')} aria-label={t('search')} className="input flex-1" />
        <button className="btn-secondary">{t('search')}</button>
      </form>
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {shown.length === 0 && <li className="p-3">{t('noResults')}</li>}
        {shown.map((c) => (
          <li key={c.id}>
            <Link href={`/owner/customers/${c.id}`} className="flex items-center gap-3 p-3">
              <span className="flex-1 font-medium">{ownerListName(c, t)}</span>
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
