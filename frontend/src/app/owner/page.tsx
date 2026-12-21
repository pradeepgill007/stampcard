'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { QrCode } from '@/lib/qr';
import { Scanner } from '@/lib/Scanner';
import type { CardView, OwnerCard, Shop } from '@/lib/types';
import { StampGrid } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

const UNDO_MS = 10 * 60_000;

export default function StampScreen() {
  const t = useT();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const [scanning, setScanning] = useState(false);
  const [view, setView] = useState<CardView | null>(null);
  const [results, setResults] = useState<OwnerCard[] | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [undoUntil, setUndoUntil] = useState(0);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);

  // Hide the undo button when its 10 minutes are up.
  useEffect(() => {
    if (!undoUntil) return;
    const id = setTimeout(() => setUndoUntil(0), undoUntil - Date.now());
    return () => clearTimeout(id);
  }, [undoUntil]);

  const fail = useCallback(
    (e: unknown) => {
      const body = (e instanceof ApiError ? e.body : null) as { code?: string; seconds?: number } | null;
      if (e instanceof ApiError && e.status === 404) setError(t('cardNotFound'));
      else if (body?.code === 'too_soon') setError(t('tooSoon').replace('{n}', String(body.seconds)));
      else setError(t('somethingWrong'));
    },
    [t],
  );

  const open = useCallback(
    (v: CardView, msg = '') => {
      setView(v);
      setResults(null);
      setMessage(msg);
      setError('');
      setLink('');
      setUndoUntil(v.lastEvent ? Date.now() + UNDO_MS : 0);
    },
    [],
  );

  const onScan = useCallback(
    (code: string) => {
      setScanning(false);
      api<CardView>(`/owner/scan/${encodeURIComponent(code)}`).then((v) => open(v), fail);
    },
    [open, fail],
  );

  async function act(path: string, msg: string, body?: unknown) {
    setBusy(true);
    try {
      open(await api<CardView>(path, { method: 'POST', body }), msg);
    } catch (e) {
      fail(e);
    }
    setBusy(false);
  }

  async function search(form: FormData) {
    setView(null);
    setError('');
    setResults(await api<OwnerCard[]>(`/owner/search?q=${encodeURIComponent(String(form.get('q')))}`));
  }

  async function showLink(id: string) {
    const { token } = await api<{ token: string }>(`/owner/cards/${id}/link`);
    setLink(`${window.location.origin}/card/${token}`);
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
                onClick={() => api<CardView>(`/owner/cards/${c.id}`).then((v) => open({ ...v, lastEvent: null }), fail)}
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
            {card.stamps} / {shop.slots} · {t('rewardsEarned')}: {card.rewards}
          </p>
          {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}

          {card.rewardReady ? (
            <button type="button" disabled={busy} className="btn py-4 text-lg" onClick={() => act(`/owner/cards/${card.id}/reward`, t('rewardGiven'))}>
              🎁 {t('giveReward')}
            </button>
          ) : (
            <button type="button" disabled={busy} className="btn py-4 text-lg" onClick={() => act(`/owner/cards/${card.id}/stamp`, t('stampAdded'))}>
              {t('addStamp')}
            </button>
          )}

          {undoUntil > 0 && view?.lastEvent && (
            <button type="button" disabled={busy} className="btn-secondary" onClick={() => act(`/owner/events/${view.lastEvent!.id}/undo`, t('undone'))}>
              ↩ {t('undo')}
            </button>
          )}

          {card.canCarryOver && (
            <form
              action={(f) => act(`/owner/cards/${card.id}/carryover`, t('carryOverDone'), { count: Number(f.get('count')) })}
              className="flex flex-col gap-2 border-t border-zinc-200 pt-4"
            >
              <label htmlFor="count" className="text-sm">{t('carryOver')}</label>
              <div className="flex gap-2">
                <input id="count" name="count" type="number" min={1} max={shop.slots - 1} required className="input w-24" />
                <button className="btn-secondary">{t('apply')}</button>
              </div>
            </form>
          )}

          {link ? (
            <div className="flex flex-col items-center gap-2 border-t border-zinc-200 pt-4">
              <QrCode value={link} className="w-56" />
              <p className="text-center text-sm text-zinc-600">{t('showLinkHint')}</p>
              <button type="button" className="text-sm link" onClick={() => setLink('')}>{t('close')}</button>
            </div>
          ) : (
            <button type="button" className="text-sm link" onClick={() => showLink(card.id)}>
              {t('showLink')}
            </button>
          )}
        </section>
      )}
    </main>
  );
}
