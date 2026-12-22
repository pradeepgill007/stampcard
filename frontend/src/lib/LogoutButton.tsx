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
      className="group inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white py-1.5 pr-4 pl-3 text-sm font-medium text-zinc-700 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      onClick={() => api('/auth/logout', { method: 'POST' }).then(() => router.push('/login'))}
    >
      <svg
        aria-hidden="true"
        className="size-4 transition group-hover:translate-x-0.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
      </svg>
      {t('logout')}
    </button>
  );
}
