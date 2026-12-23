'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useT } from '@/lib/i18n';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function ShopInfoPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  // Reuse the admin list; there are only ~10 shops.
  const { data: shops } = useApi<Shop[]>('/admin/shops');
  const shop = shops?.find((s) => s.id === id);

  if (!shops) return null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-6">
      <Link href="/admin" className="btn-secondary btn-sm self-start">← {t('back')}</Link>
      {shop ? (
        <>
          <h1 className="text-2xl font-semibold break-words">{shop.name}</h1>
          <dl className="rounded-lg border border-zinc-200 bg-white p-4">
            <dt className="text-sm text-zinc-600">{t('customers')}</dt>
            <dd className="text-3xl font-semibold">{shop.customers}</dd>
          </dl>
        </>
      ) : (
        <p>{t('notFound')}</p>
      )}
    </main>
  );
}
