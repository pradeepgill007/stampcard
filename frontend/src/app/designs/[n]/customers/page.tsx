'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Icon, Punches } from '@/designs/ui';
import { api } from '@/lib/api';
import { ownerListName } from '@/lib/cardName';
import { useLang, useT } from '@/lib/i18n';
import { ago } from '@/lib/time';
import type { OwnerCard, Shop } from '@/lib/types';
import { stampsNeeded } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

// Logic as in app/owner/customers/page.tsx.
export default function CustomersPage() {
  const t = useT();
  const { lang } = useLang();
  const { n } = useParams<{ n: string }>();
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
  const needed = stampsNeeded(shop);

  return (
    <main>
      <form action={search} className="search">
        <Icon name="search" />
        <input name="q" type="search" minLength={3} placeholder={t('searchPlaceholder')} aria-label={t('search')} className="input" />
        <button className="btn-secondary">{t('search')}</button>
      </form>
      <ul className="list">
        {shown.length === 0 && <li className="empty">{t('noResults')}</li>}
        {shown.map((c) => (
          <li key={c.id}>
            <Link href={`/owner${n}/customers/${c.id}`} className="row">
              <span className="name">{ownerListName(c, t)}</span>
              <Punches stamps={c.stamps} needed={needed} />
              {c.rewardReady ? (
                <span className="ready">
                  <Icon name="gift" />
                  <span>{t('reward')}</span>
                </span>
              ) : (
                <span className="count">
                  {c.stamps}/{needed}
                </span>
              )}
              <span className="ago">{ago(c.lastVisitAt, lang, t('never'))}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
