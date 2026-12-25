'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { ownerListName } from '@/lib/cardName';
import { fill, useLang, useT } from '@/lib/i18n';
import { SupportSearch } from '@/lib/SupportSearch';
import { dateTime } from '@/lib/time';
import type { OwnerCard, Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

type Overview = {
  shop: Shop;
  unusual: { card: OwnerCard; count: number; at: string }[];
};

export default function SupportPage() {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, error: loadError } = useApi<Overview>(`/admin/shops/${id}/support`);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loadError) return <p className="p-6">{t('notFound')}</p>;
  if (!data) return null;
  const { shop, unusual } = data;

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch {
      setError(t('somethingWrong'));
    }
    setBusy(false);
  }

  const viewAsOwner = () =>
    run(async () => {
      await api(`/auth/view/${id}`, { method: 'POST' });
      router.push('/owner');
    });

  const resetPassword = () => {
    if (!confirm(fill(t('resetConfirm'), { name: shop.name }))) return;
    void run(async () => {
      setPassword((await api<{ password: string }>(`/admin/shops/${id}/reset-password`, { method: 'POST' })).password);
    });
  };

  const cardHref = (c: OwnerCard) => `/admin/shops/${id}/support/${c.id}`;
  const settings = [
    [t('ownerEmail'), shop.ownerEmail],
    [t('customers'), shop.customers],
    [t('slots'), shop.slots],
    [t('reward'), shop.reward],
  ] as const;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <Link href="/admin" className="btn-secondary btn-sm self-start">← {t('back')}</Link>
      <h1 className="text-2xl font-semibold break-words">{t('support')}: {shop.name}</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{t('findCustomer')}</h2>
        <SupportSearch
          shopId={id}
          action={(c) => (
            <Link href={cardHref(c)} className="btn-secondary btn-sm">{t('info')}</Link>
          )}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{t('unusualActivity')}</h2>
        {unusual.length === 0 ? (
          <p className="text-sm text-zinc-600">{t('unusualNone')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-amber-200 rounded-lg border border-amber-300 bg-amber-50">
            {unusual.map((u) => (
              <li key={u.card.id}>
                <Link href={cardHref(u.card)} className="block p-3">
                  <span className="font-medium break-words">⚠️ {ownerListName(u.card, t)}</span>
                  <span className="block text-sm text-zinc-700">
                    {fill(t('unusualEntry'), { n: u.count, date: dateTime(u.at, lang) })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{t('ownerAccess')}</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={viewAsOwner} className="btn-secondary">{t('viewAsOwner')}</button>
          <button type="button" disabled={busy} onClick={resetPassword} className="btn-secondary">{t('resetPassword')}</button>
        </div>
        {password && (
          <div role="status" className="flex flex-col gap-1 rounded-lg bg-green-50 p-4 text-green-900">
            <p className="text-sm">{t('temporaryPassword')}</p>
            <p className="font-mono text-2xl select-all">{password}</p>
            <p className="text-sm">{t('temporaryPasswordHint')}</p>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">{t('shopSettings')}</h2>
          <Link href={`/admin/shops/${id}`} className="btn-secondary btn-sm">{t('edit')}</Link>
        </div>
        <dl className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white text-sm">
          {settings.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 p-3">
              <dt className="text-zinc-600">{label}</dt>
              <dd className="text-right font-medium break-all">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
