'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useT } from '@/lib/i18n';
import { JoinPoster } from '@/lib/JoinPoster';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function JoinQrPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const { data: shop } = useApi<Shop>(`/shops/${id}`);

  if (!shop) return null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-6 p-6">
      <div className="flex w-full justify-between print:hidden">
        <Link href="/admin" className="btn-secondary btn-sm">← {t('back')}</Link>
        <button type="button" className="btn" onClick={() => window.print()}>{t('print')}</button>
      </div>
      <JoinPoster shop={shop} />
    </main>
  );
}
