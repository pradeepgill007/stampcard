'use client';

import { useRouter } from 'next/navigation';
import { useT } from './i18n';
import type { OwnerShop } from './types';

/** The gear in the owner's header. Not for the admin's view, nor while a new password is asked for anyway. */
export function SettingsButton({ shop, base }: { shop?: OwnerShop; base: string }) {
  const t = useT();
  const router = useRouter();
  if (!shop || shop.viewOnly || shop.mustChangePassword) return null;
  return (
    <button
      type="button"
      title={t('settings')}
      aria-label={t('settings')}
      className="inline-flex rounded-full border border-zinc-200 bg-white p-2 text-zinc-700 shadow-sm transition hover:bg-zinc-100 active:scale-95"
      onClick={() => router.push(`${base}/settings`)}
    >
      <svg
        aria-hidden="true"
        className="size-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.09 14H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.91 10H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    </button>
  );
}
