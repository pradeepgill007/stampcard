'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LangSwitch, useT } from '@/lib/i18n';
import { LogoutButton } from '@/lib/LogoutButton';
import { OwnerGate } from '@/lib/OwnerGate';
import { SettingsButton } from '@/lib/SettingsButton';
import type { OwnerShop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const t = useT();
  const path = usePathname();
  // Also wakes the API on Render's free plan as soon as the app opens.
  const { data: shop, reload } = useApi<OwnerShop>('/owner/shop');
  const tab = (href: string, label: string) => {
    const active = path === href || (href !== '/owner' && path.startsWith(href));
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`-mb-px flex-1 border-b-2 px-2 py-3 text-center text-sm font-medium whitespace-nowrap transition ${
          active
            ? 'border-primary text-primary'
            : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-800'
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">
      <header className="flex items-center justify-between gap-2 print:hidden">
        <h1 className="text-xl font-semibold" style={{ color: shop?.color }}>
          {shop?.name}
        </h1>
        <div className="flex items-center gap-3">
          <LangSwitch />
          <SettingsButton shop={shop} base="/owner" />
          <LogoutButton />
        </div>
      </header>
      <nav className="flex border-b border-zinc-200 print:hidden">
        {tab('/owner', t('stampScreen'))}
        {tab('/owner/customers', t('customers'))}
        {tab('/owner/offers', t('offers'))}
        {tab('/owner/qr', t('joinQr'))}
      </nav>
      <OwnerGate shop={shop} reload={reload}>
        {children}
      </OwnerGate>
    </div>
  );
}
