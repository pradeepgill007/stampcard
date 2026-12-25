'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import type { Stats } from '@/lib/MonthStats';
import { useViewOnly } from '@/lib/OwnerGate';
import { dateTime } from '@/lib/time';
import { useApi } from '@/lib/useApi';

type Offer = {
  id: string;
  message: string;
  audience: 'all' | 'inactive';
  customers: number;
  createdAt: string;
};

// Logic as in app/owner/offers/page.tsx.
export default function OffersPage() {
  const t = useT();
  const viewOnly = useViewOnly();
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
      const { customers } = await api<{ customers: number }>(
        '/owner/offers',
        { body: { message: form.get('message'), audience: form.get('audience') } },
      );
      setNotice(t('offerSent').replace('{n}', String(customers)));
      setFormKey((k) => k + 1); // clear the form
      reload();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 400 ? t('checkInput') : t('somethingWrong'));
    }
    setBusy(false);
  }

  if (!offers || !reach) return null;

  return (
    <main>
      {stats && (
        <section className="stats">
          <h2>{t('statsMonth')}</h2>
          <dl style={{ '--digits': String(Math.max(stats.stamps, stats.rewards, stats.newCustomers)).length } as React.CSSProperties}>
            {(
              [
                [stats.stamps, t('statStamps')],
                [stats.rewards, t('statRewards')],
                [stats.newCustomers, t('statNew')],
              ] as const
            ).map(([value, name]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <form key={formKey} action={send} className="compose">
        <h2>{t('newOffer')}</h2>
        <label className="message">
          <span>{t('offerMessage')}</span>
          <textarea name="message" required maxLength={1000} rows={4} className="input" />
        </label>
        <fieldset>
          <legend>{t('audience')}</legend>
          <label>
            <input type="radio" name="audience" value="all" defaultChecked />
            <span>{t('audienceAll').replace('{n}', String(reach.all))}</span>
          </label>
          <label>
            <input type="radio" name="audience" value="inactive" />
            <span>{t('audienceInactive').replace('{n}', String(reach.inactive))}</span>
          </label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <button disabled={busy || viewOnly} className="btn">{t('sendOffer')}</button>
      </form>

      <section className="sent">
        <h2>{t('sentOffers')}</h2>
        <ul>
          {offers.map((o) => (
            <li key={o.id}>
              <p>{o.message}</p>
              <small>
                {dateTime(o.createdAt, lang)} · {o.audience === 'all' ? t('allCustomers') : t('inactive30')} ·{' '}
                {t('offerSent').replace('{n}', String(o.customers))}
              </small>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
