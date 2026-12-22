'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LangSwitch, useT } from '@/lib/i18n';
import { LogoutButton } from '@/lib/LogoutButton';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const t = useT();
  const path = usePathname();
  // Also wakes the API on Render's free plan as soon as the app opens.
  const { data: shop } = useApi<Shop>('/owner/shop');
  const tab = (href: string, label: string) => (
    <Link
      href={href}
      className={`rounded-lg px-3 py-2 ${path === href || (href !== '/owner' && path.startsWith(href)) ? 'bg-primary text-white' : 'text-zinc-700'}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">
      <header className="flex items-center justify-between gap-2 print:hidden">
        <h1 className="text-xl font-semibold" style={{ color: shop?.color }}>
          {shop?.name}
        </h1>
        <div className="flex items-center gap-3">
          <LangSwitch />
          <LogoutButton />
        </div>
      </header>
      <nav className="flex flex-wrap gap-1 print:hidden">
        {tab('/owner', t('stampScreen'))}
        {tab('/owner/customers', t('customers'))}
        {tab('/owner/offers', t('offers'))}
        {tab('/owner/qr', t('joinQr'))}
      </nav>
      {children}
    </div>
  );
}
