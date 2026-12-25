'use client';

import Link from 'next/link';
import { LangSwitch, useT } from '@/lib/i18n';
import { LogoutButton } from '@/lib/LogoutButton';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function AdminPage() {
  const t = useT();
  const { data: shops } = useApi<Shop[]>('/admin/shops');

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t('shops')}</h1>
        <div className="flex items-center gap-4">
          <LangSwitch />
          <LogoutButton />
        </div>
      </header>
      <div className="flex gap-3">
        <Link href="/admin/shops/new" className="btn">
          {t('newShop')}
        </Link>
        <Link href="/admin/templates" className="btn-secondary">
          {t('masterCards')}
        </Link>
      </div>
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {shops?.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 p-4">
            <span className="size-4 rounded-full" style={{ background: s.color }} />
            <div className="min-w-56 flex-1">
              <p className="font-medium">{s.name}</p>
              <p className="text-sm text-zinc-600">
                {s.slots} × · {s.reward} · {s.ownerEmail}
              </p>
            </div>
            <Link href={`/admin/shops/${s.id}`} className="btn-secondary btn-sm">
              {t('edit')}
            </Link>
            <Link href={`/admin/shops/${s.id}/qr`} className="btn-secondary btn-sm">
              {t('joinQr')}
            </Link>
            <Link href={`/admin/shops/${s.id}/support`} className="btn-secondary btn-sm">
              {t('support')}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
