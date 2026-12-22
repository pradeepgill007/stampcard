'use client';

import { useRouter } from 'next/navigation';
import { api } from './api';
import { useT } from './i18n';

export function LogoutButton() {
  const t = useT();
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn-secondary btn-sm"
      onClick={() => api('/auth/logout', { method: 'POST' }).then(() => router.push('/login'))}
    >
      {t('logout')}
    </button>
  );
}
