'use client';

import { useState, type ReactNode } from 'react';
import { api } from './api';
import { ownerListName } from './cardName';
import { useT, type Key } from './i18n';
import type { OwnerCard } from './types';

/** The admin's customer search within one shop. `action` draws what can be done with a result. */
export function SupportSearch({
  shopId,
  exclude,
  action,
}: {
  shopId: string;
  exclude?: string; // a card id to leave out
  action: (c: OwnerCard) => ReactNode;
}) {
  const t = useT();
  const [results, setResults] = useState<OwnerCard[] | null>(null);
  const [error, setError] = useState<Key | ''>('');

  async function search(q: string) {
    setError('');
    setResults(null);
    if (q.length < 3) return setError('searchHint');
    try {
      const found = await api<OwnerCard[]>(`/admin/shops/${shopId}/customers?q=${encodeURIComponent(q)}`);
      setResults(found.filter((c) => c.id !== exclude));
    } catch {
      setError('somethingWrong');
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void search(String(new FormData(e.currentTarget).get('q') ?? '').trim());
        }}
        className="flex gap-2"
      >
        <input name="q" type="search" placeholder={t('searchPlaceholder')} aria-label={t('findCustomer')} className="input min-w-0 flex-1" />
        <button className="btn-secondary">{t('search')}</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{t(error)}</p>}
      {results && (
        <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {results.length === 0 && <li className="p-3">{t('noResults')}</li>}
          {results.map((c) => (
            <li key={c.id} className="flex items-center gap-3 p-3">
              <span className="min-w-0 flex-1 break-words">
                <span className="font-medium">{ownerListName(c, t)}</span>
                {c.name && <span className="block text-sm text-zinc-600">{[c.number, c.phone, c.email].filter(Boolean).join(' · ')}</span>}
              </span>
              {action(c)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
