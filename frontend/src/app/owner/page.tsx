'use client';

import { useCallback, useState } from 'react';
import { api } from '@/lib/api';
import { CardActions, errorText } from '@/lib/CardActions';
import { useT } from '@/lib/i18n';
import { Scanner } from '@/lib/Scanner';
import type { CardView, OwnerCard, Shop } from '@/lib/types';
import { StampGrid, stampsNeeded } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

export default function StampScreen() {
  const t = useT();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const [scanning, setScanning] = useState(false);
  const [view, setView] = useState<CardView | null>(null);
  const [results, setResults] = useState<OwnerCard[] | null>(null);
  const [error, setError] = useState('');

  const fail = useCallback((e: unknown) => setError(errorText(e, t)), [t]);

  const open = useCallback((v: CardView) => {
    setView(v);
    setResults(null);
    setError('');
  }, []);

  const onScan = useCallback(
    (code: string) => {
      setScanning(false);
      api<CardView>(`/owner/scan/${encodeURIComponent(code)}`).then((v) => open(v), fail);
    },
    [open, fail],
  );

  async function search(form: FormData) {
    setView(null);
    setError('');
    setResults(await api<OwnerCard[]>(`/owner/search?q=${encodeURIComponent(String(form.get('q')))}`));
  }

  if (!shop) return null;
  const card = view?.card;

  return (
    <main className="flex flex-col gap-4">
      {scanning ? (
        <>
          <Scanner onScan={onScan} />
          <button type="button" className="btn-secondary" onClick={() => setScanning(false)}>
            {t('stopScan')}
          </button>
        </>
      ) : (
        <button
          type="button"
          className="btn py-6 text-lg"
          style={{ background: shop.color }}
          onClick={() => {
            setView(null);
            setError('');
            setScanning(true);
          }}
        >
          📷 {t('scan')}
        </button>
      )}

      <form action={search} className="flex gap-2">
        <input name="q" required minLength={3} placeholder={t('searchPlaceholder')} aria-label={t('search')} className="input flex-1" />
        <button className="btn-secondary">{t('search')}</button>
      </form>

      {results && (
        <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {results.length === 0 && <li className="p-3">{t('noResults')}</li>}
          {results.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="w-full p-3 text-left"
                onClick={() => api<CardView>(`/owner/cards/${c.id}`).then((v) => open(v), fail)}
              >
                <span className="font-medium">{c.name}</span>{' '}
                <span className="text-sm text-zinc-600">{c.phone ?? c.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}

      {card && (
        <section className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
          <div>
            <p className="text-lg font-semibold">{card.name}</p>
            <p className="text-sm text-zinc-600">{card.phone ?? card.email}</p>
          </div>
          <StampGrid stamps={card.stamps} shop={shop} />
          <p className="text-sm text-zinc-600">
            {card.stamps} / {stampsNeeded(shop)} · {t('rewardsEarned')}: {card.rewards}
          </p>
          <CardActions key={card.id} view={view} shop={shop} onChange={setView} />
        </section>
      )}
    </main>
  );
}
