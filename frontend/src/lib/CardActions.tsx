'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import { useT } from './i18n';
import { useViewOnly } from './OwnerGate';
import { QrCode } from './qr';
import type { CardView } from './types';
import { useApi } from './useApi';

const UNDO_MS = 10 * 60_000;

export function errorText(e: unknown, t: ReturnType<typeof useT>) {
  const body = (e instanceof ApiError ? e.body : null) as { code?: string; seconds?: number } | null;
  if (e instanceof ApiError && e.status === 404) return t('cardNotFound');
  if (body?.code === 'too_soon') return t('tooSoon').replace('{n}', String(body.seconds));
  return t('somethingWrong');
}

/** Stamp / reward / undo and the card-link QR for one card. Shared by the stamp screen and customer page. */
export function CardActions({
  view,
  onChange,
  scanned,
  children,
}: {
  view: CardView;
  onChange: (v: CardView) => void;
  scanned?: boolean; // opened by scanning the customer's card, not from the list
  children?: React.ReactNode; // shown right below the stamp/reward button
}) {
  const t = useT();
  const viewOnly = useViewOnly();
  const card = view.card;
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [undo, setUndo] = useState<{ id: string; until: number } | null>(null);
  // Always shown: the customer scans it to (re)open their card on their own phone.
  const { data: link } = useApi<{ token: string }>(`/owner/cards/${card.id}/link`);
  const [busy, setBusy] = useState(false);
  // Found by card number only: anyone could have read that number out, so a reward needs the scan.
  const needsScan = !scanned && !card.phone && !card.email;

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
      setUndo(v.lastEvent ? { id: v.lastEvent.id, until: Date.now() + UNDO_MS } : null);
      onChange(v);
    } catch (e) {
      setMessage('');
      setError(errorText(e, t));
    }
    setBusy(false);
  }

  return (
    <>
      {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}

      {viewOnly ? null : card.rewardReady && needsScan ? (
        <p className="rounded-lg bg-green-50 p-3 text-green-800">{t('scanForReward')}</p>
      ) : card.rewardReady ? (
        <button type="button" disabled={busy} className="btn py-4 text-lg" onClick={() => act(`/owner/cards/${card.id}/reward`, t('rewardGiven'))}>
          <span aria-hidden="true">🎁</span> {t('giveReward')}
        </button>
      ) : (
        <button type="button" disabled={busy} className="btn py-4 text-lg" onClick={() => act(`/owner/cards/${card.id}/stamp`, t('stampAdded'))}>
          {t('addStamp')}
        </button>
      )}
      {children}

      {undo && (
        <button type="button" disabled={busy} className="btn-secondary" onClick={() => act(`/owner/events/${undo.id}/undo`, t('undone'))}>
          <span aria-hidden="true">↩</span> {t('undo')}
        </button>
      )}

      {link && (
        <div className="flex flex-col items-center gap-2 border-t border-zinc-200 pt-4">
          <QrCode value={`${window.location.origin}/card/${link.token}`} className="w-56" />
          <p className="text-center text-sm text-zinc-600">{t('showLinkHint')}</p>
        </div>
      )}
    </>
  );
}
