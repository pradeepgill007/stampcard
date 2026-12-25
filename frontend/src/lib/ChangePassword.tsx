'use client';

import { useState } from 'react';
import { api, ApiError } from './api';
import { useT, type Key } from './i18n';

/** `forced`: right after logging in with a temporary password, so it isn't asked again. */
export function ChangePassword({ forced, onChanged }: { forced?: boolean; onChanged?: () => void }) {
  const t = useT();
  const [error, setError] = useState<Key | ''>('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(form: FormData) {
    const get = (name: string) => String(form.get(name) ?? '');
    setDone(false);
    if (get('password').length < 8) return setError('passwordTooShort');
    if (get('password') !== get('repeat')) return setError('passwordsDiffer');
    setBusy(true);
    setError('');
    try {
      await api('/auth/password', { body: { current: get('current'), password: get('password') } });
      setDone(true);
      onChanged?.();
    } catch (e) {
      const code = ((e as ApiError).body as { code?: string } | null)?.code;
      const locked = e instanceof ApiError && e.status === 429;
      setError(
        locked ? 'tooManyAttempts' : code === 'wrong_password' ? 'wrongPassword' : code === 'same_password' ? 'samePassword' : 'somethingWrong',
      );
    }
    setBusy(false);
  }

  const field = (name: string, label: Key, autoComplete: string) => (
    <label className="flex flex-col gap-1">
      {t(label)}
      <input name={name} type="password" required maxLength={200} autoComplete={autoComplete} className="input" />
    </label>
  );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save(new FormData(e.currentTarget));
      }}
      className="flex w-full max-w-sm flex-col gap-4 self-center rounded-2xl bg-white p-5 text-zinc-900 shadow-sm"
    >
      <h2 className="text-lg font-semibold">{t('changePassword')}</h2>
      {forced ? <p>{t('chooseOwnPassword')}</p> : field('current', 'currentPassword', 'current-password')}
      {field('password', 'newPassword', 'new-password')}
      {field('repeat', 'repeatPassword', 'new-password')}
      {error && <p role="alert" className="text-red-700">{t(error)}</p>}
      {done && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{t('passwordChanged')}</p>}
      <button disabled={busy} className="btn">{t('save')}</button>
    </form>
  );
}
