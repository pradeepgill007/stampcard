'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import { useT } from './i18n';
import { QrCode } from './qr';
import type { CardView, Shop } from './types';

const UNDO_MS = 10 * 60_000;

export function errorText(e: unknown, t: ReturnType<typeof useT>) {
  const body = (e instanceof ApiError ? e.body : null) as { code?: string; seconds?: number } | null;
  if (e instanceof ApiError && e.status === 404) return t('cardNotFound');
  if (body?.code === 'too_soon') return t('tooSoon').replace('{n}', String(body.seconds));
  return t('somethingWrong');
}

/** Stamp / reward / undo / carry-over / card link for one card. Shared by the stamp screen and customer page. */
export function CardActions({
  view,
  shop,
  onChange,
  children,
}: {
  view: CardView;
  shop: Shop;
  onChange: (v: CardView) => void;
  children?: React.ReactNode; // shown right below the stamp/reward button
}) {
  const t = useT();
  const card = view.card;
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [undo, setUndo] = useState<{ id: string; until: number } | null>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);

  // Hide the undo button when its 10 minutes are up.
  useEffect(() => {
    if (!undo) return;
    const id = setTimeout(() => setUndo(null), undo.until - Date.now());
    return () => clearTimeout(id);
  }, [undo]);

  async function act(path: string, msg: string, body?: unknown) {
    setBusy(true);
    try {
      const v = await api<CardView>(path, { method: 'POST', body });
      setMessage(msg);
      setError('');
      setLink('');
      setUndo(v.lastEvent ? { id: v.lastEvent.id, until: Date.now() + UNDO_MS } : null);
      onChange(v);
    } catch (e) {
      setMessage('');
      setError(errorText(e, t));
    }
    setBusy(false);
  }

  async function showLink() {
    const { token } = await api<{ token: string }>(`/owner/cards/${card.id}/link`);
    setLink(`${window.location.origin}/card/${token}`);
  }

  return (
    <>
      {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}

      {card.rewardReady ? (
        <button type="button" disabled={busy} className="btn py-4 text-lg" onClick={() => act(`/owner/cards/${card.id}/reward`, t('rewardGiven'))}>
          🎁 {t('giveReward')}
        </button>
      ) : (
        <button type="button" disabled={busy} className="btn py-4 text-lg" onClick={() => act(`/owner/cards/${card.id}/stamp`, t('stampAdded'))}>
          {t('addStamp')}
        </button>
      )}
      {children}

      {undo && (
        <button type="button" disabled={busy} className="btn-secondary" onClick={() => act(`/owner/events/${undo.id}/undo`, t('undone'))}>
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
        <button type="button" className="text-sm link" onClick={showLink}>
          {t('showLink')}
        </button>
      )}
    </>
  );
}
