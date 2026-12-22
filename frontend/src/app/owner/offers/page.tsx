'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { MonthStats, type Stats } from '@/lib/MonthStats';
import { dateTime } from '@/lib/time';
import { useApi } from '@/lib/useApi';

type Offer = {
  id: string;
  message: string;
  audience: 'all' | 'inactive';
  emailCount: number;
  walletCount: number;
  pushCount: number;
  createdAt: string;
};

export default function OffersPage() {
  const t = useT();
  const { lang } = useLang();
  const { data: offers, reload } = useApi<Offer[]>('/owner/offers');
  const { data: reach } = useApi<{ all: number; inactive: number }>('/owner/offers/reach');
  const { data: stats } = useApi<Stats>('/owner/stats');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);

  async function send(form: FormData) {
    setBusy(true);
    setError('');
    try {
      const { emailCount, walletCount, pushCount } = await api<{ emailCount: number; walletCount: number; pushCount: number }>(
        '/owner/offers',
        { body: { message: form.get('message'), audience: form.get('audience') } },
      );
      setNotice(
        t('offerSent').replace('{n}', String(emailCount)) +
          (walletCount ? ` + ${walletCount} Google Wallet` : '') +
          (pushCount ? ` + ${pushCount} ${t('phones')}` : ''),
      );
      setFormKey((k) => k + 1); // clear the form
      reload();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 400 ? t('checkInput') : t('somethingWrong'));
    }
    setBusy(false);
  }

  if (!offers || !reach) return null;

  return (
    <main className="flex flex-col gap-4">
      {stats && <MonthStats stats={stats} />}
      <form key={formKey} action={send} className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold">{t('newOffer')}</h2>
        <label className="flex flex-col gap-1">
          {t('offerMessage')}
          <textarea name="message" required maxLength={1000} rows={4} className="input" />
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1">{t('audience')}</legend>
          <label className="flex gap-2">
            <input type="radio" name="audience" value="all" defaultChecked />
            {t('audienceAll').replace('{n}', String(reach.all))}
          </label>
          <label className="flex gap-2">
            <input type="radio" name="audience" value="inactive" />
            {t('audienceInactive').replace('{n}', String(reach.inactive))}
          </label>
        </fieldset>
        <p className="text-sm text-zinc-600">{t('offerNote')}</p>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{notice}</p>}
        <button disabled={busy} className="btn">{t('sendOffer')}</button>
      </form>

      <h2 className="font-semibold">{t('sentOffers')}</h2>
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white text-sm">
        {offers.map((o) => (
          <li key={o.id} className="flex flex-col gap-1 p-3">
            <p className="whitespace-pre-line">{o.message}</p>
            <p className="text-zinc-600">
              {dateTime(o.createdAt, lang)} · {o.audience === 'all' ? t('allCustomers') : t('inactive30')} ·{' '}
              {o.emailCount} {t('emails')}
              {o.walletCount > 0 && ` · ${o.walletCount} Google Wallet`}
              {o.pushCount > 0 && ` · ${o.pushCount} ${t('phones')}`}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
