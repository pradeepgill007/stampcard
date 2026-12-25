'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { LangSwitch, useT } from '@/lib/i18n';

export default function LoginPage() {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    try {
      const { role } = await api<{ role: 'admin' | 'owner' }>('/auth/login', {
        body: { email: form.get('email'), password: form.get('password') },
      });
      router.push(role === 'admin' ? '/admin' : '/owner');
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      setError(
        status === 401 || status === 400
          ? t('loginFailed')
          : status === 429
            ? t('tooManyAttempts')
            : t('somethingWrong'),
      );
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1>
          {/* eslint-disable-next-line @next/next/no-img-element -- an SVG, nothing to optimize */}
          <img src="/logo.svg" alt="Stammstempel" width={189} height={56} />
        </h1>
        <LangSwitch />
      </div>
      <form action={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          {t('email')}
          <input name="email" type="email" required autoComplete="username" className="input" />
        </label>
        <label className="flex flex-col gap-1">
          {t('password')}
          <input name="password" type="password" required autoComplete="current-password" className="input" />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={busy} className="btn">{t('login')}</button>
      </form>
    </main>
  );
}
