'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useT } from '@/lib/i18n';
import { QrCode } from '@/lib/qr';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

/** Printable counter poster with the shop's join QR. */
export default function JoinQrPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const { data: shop } = useApi<Shop>(`/shops/${id}`);

  if (!shop) return null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-6 p-6 text-center">
      <div className="flex w-full justify-between print:hidden">
        <Link href="/admin" className="btn-secondary btn-sm">← {t('back')}</Link>
        <button type="button" className="btn" onClick={() => window.print()}>{t('print')}</button>
      </div>
      {shop.hasLogo && (
        // eslint-disable-next-line @next/next/no-img-element -- served by our API
        <img src={`/api/shops/${shop.id}/logo`} alt="" className="max-h-24" />
      )}
      <h1 className="text-3xl font-semibold" style={{ color: shop.color }}>{shop.name}</h1>
      <QrCode value={shop.joinUrl} className="w-72" />
      <p className="text-xs text-zinc-500 print:hidden">{shop.joinUrl}</p>
      <p className="text-xl">Scannen und digitale Stempelkarte holen</p>
      <p className="text-lg text-zinc-600">Scan to get your digital stamp card</p>
    </main>
  );
}
