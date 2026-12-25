'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { ownerCardName, ownerCardNumber } from '@/lib/cardName';
import { fill, useLang, useT, type Key } from '@/lib/i18n';
import { SupportSearch } from '@/lib/SupportSearch';
import { ago, dateTime } from '@/lib/time';
import type { HistoryEntry, OwnerCard, SupportCard } from '@/lib/types';
import { stampsNeeded } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

const label: Record<HistoryEntry['type'], Key> = {
  stamp: 'evStamp',
  reward: 'evReward',
  carryover: 'evCarryover',
};

export default function SupportCardPage() {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const { id, cardId } = useParams<{ id: string; cardId: string }>();
  const { data, error: loadError, reload } = useApi<SupportCard>(`/admin/cards/${cardId}`);
  const [notice, setNotice] = useState<Key | ''>('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [merges, setMerges] = useState(0); // a new key clears the duplicate search

  if (loadError) return <p className="p-6">{t('notFound')}</p>;
  if (!data) return null;
  const { shop, card, history, link, unusual } = data;
  const max = stampsNeeded(shop);
  const name = ownerCardName(card, t);
  const back = `/admin/shops/${id}/support`;

  /** Every change asks first. */
  async function change(question: string, work: () => Promise<unknown>, done: Key) {
    if (!confirm(question)) return;
    setBusy(true);
    setFailed(false);
    setNotice('');
    try {
      await work();
      setNotice(done);
      reload();
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  function correct(form: FormData) {
    const to = Number(form.get('stamps'));
    if (to === card.stamps) return;
    void change(
      fill(t('correctConfirm'), { from: card.stamps, to }),
      () => api(`/admin/cards/${cardId}`, { method: 'PATCH', body: { stamps: to } }),
      'saved',
    );
  }

  function merge(other: OwnerCard) {
    const sum = card.stamps + other.stamps;
    const question = fill(t('mergeConfirm'), { other: ownerCardName(other, t), name, n: Math.min(sum, max) });
    const lost = sum > max ? `\n\n${fill(t('mergeLost'), { max, lost: sum - max })}` : '';
    void change(
      question + lost,
      async () => {
        await api(`/admin/cards/${cardId}/merge`, { body: { duplicateId: other.id } });
        setMerges((n) => n + 1);
      },
      'merged',
    );
  }

  async function remove() {
    if (!confirm(fill(t('deleteCustomerConfirm'), { name }))) return;
    setBusy(true);
    try {
      await api(`/admin/cards/${cardId}`, { method: 'DELETE' });
      alert(t('customerDeleted'));
      router.replace(back);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  const box = 'flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm';
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <Link href={back} className="btn-secondary btn-sm self-start">← {t('back')}</Link>
      {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{t(notice)}</p>}
      {failed && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{t('somethingWrong')}</p>}

      <section className={box}>
        <div className="flex flex-wrap justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold break-words">{name}</h1>
            <p className="text-sm text-zinc-600">{shop.name}</p>
          </div>
          <div className="text-right text-sm text-zinc-600 break-all">
            {[ownerCardNumber(card, t), card.phone, card.email].map((x) => x && <p key={x}>{x}</p>)}
          </div>
        </div>
        <p>
          <b>{card.stamps} / {max}</b> {t('statStamps')} · {t('rewardsEarned')}: {card.rewards}
          <br />
          {t('lastVisit')}: {ago(card.lastVisitAt, lang, t('never'))}
        </p>
        {unusual && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
            ⚠️ {t('unusualActivity')}: {fill(t('unusualEntry'), { n: unusual.count, date: dateTime(unusual.at, lang) })}
          </p>
        )}
      </section>

      <section className={box}>
        <h2 className="font-semibold">{t('correctStamps')}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            correct(new FormData(e.currentTarget));
          }}
          className="flex items-center gap-3"
        >
          <input
            key={card.stamps}
            name="stamps"
            type="number"
            required
            min={0}
            max={max}
            defaultValue={card.stamps}
            aria-label={t('correctStamps')}
            className="input w-24"
          />
          <span className="text-zinc-600">/ {max}</span>
          <button disabled={busy} className="btn">{t('save')}</button>
        </form>
      </section>

      <section className={box}>
        <h2 className="font-semibold">{t('cardLink')}</h2>
        <p className="text-sm break-all text-zinc-600">{link}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigator.clipboard.writeText(link).then(() => setNotice('copied'), () => setFailed(true))}
          >
            {t('copyLink')}
          </button>
          {card.email && (
            <button
              type="button"
              disabled={busy}
              className="btn-secondary"
              onClick={() =>
                change(
                  fill(t('resendConfirm'), { email: card.email! }),
                  () => api(`/admin/cards/${cardId}/resend`, { method: 'POST' }),
                  'resent',
                )
              }
            >
              {t('resendLink')}
            </button>
          )}
        </div>
        {!card.email && <p className="text-sm text-zinc-600">{t('resendNoEmail')}</p>}
      </section>

      <section className={box}>
        <h2 className="font-semibold">{t('mergeCards')}</h2>
        <p className="text-sm text-zinc-600">{t('mergeHint')}</p>
        <SupportSearch
          key={merges}
          shopId={id}
          exclude={cardId}
          action={(c) => (
            <>
              <span className="text-sm text-zinc-600">{c.stamps}/{max}</span>
              <button type="button" disabled={busy} className="btn-secondary btn-sm" onClick={() => merge(c)}>
                {t('merge')}
              </button>
            </>
          )}
        />
      </section>

      <section className={box}>
        <h2 className="font-semibold">{t('history')}</h2>
        {history.length === 0 && <p className="text-sm text-zinc-600">{t('never')}</p>}
        <ul className="flex flex-col divide-y divide-zinc-200 text-sm">
          {history.map((e) => (
            <li key={e.id} className={`flex justify-between gap-3 py-2 ${e.undone ? 'text-zinc-400 line-through' : ''}`}>
              <span>
                {t(label[e.type])}
                {e.type === 'carryover' && ` (${e.count})`}
                {e.undone && ` · ${t('evUndone')}`}
              </span>
              <span>{dateTime(e.at, lang)}</span>
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        disabled={busy}
        onClick={remove}
        className="self-center rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
      >
        {t('deleteCustomer')}
      </button>
    </main>
  );
}
