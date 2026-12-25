'use client';

import { useState } from 'react';
import { api, ApiError } from './api';
import { useT, type Key } from './i18n';
import { validPhone } from './phone';

/** For customers who joined without details: a number lets the shop find their card. */
export function AddPhone({ token, onAdded }: { token: string; onAdded: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Key | ''>('');

  async function save(form: FormData) {
    const phone = String(form.get('phone') ?? '');
    if (!validPhone(phone)) return setError('invalidPhone');
    setBusy(true);
    setError('');
    try {
      await api(`/cards/${token}/phone`, { body: { phone } });
      onAdded();
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      setError(status === 409 ? 'phoneTaken' : status === 400 ? 'invalidPhone' : 'somethingWrong');
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-secondary rounded-full py-3">
        {t('addPhone')}
      </button>
    );
  }
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save(new FormData(e.currentTarget));
      }}
      className="flex flex-col gap-3"
    >
      <input
        name="phone"
        type="tel"
        autoComplete="tel"
        autoFocus
        maxLength={30}
        placeholder={t('phone')}
        aria-label={t('phone')}
        aria-invalid={!!error}
        aria-describedby={error ? 'add-phone-error' : undefined}
        onChange={() => setError('')}
        className="input"
      />
      {error && <span id="add-phone-error" className="text-sm text-red-700">{t(error)}</span>}
      <button disabled={busy} className="btn">{t('save')}</button>
    </form>
  );
}
