'use client';

import Link from 'next/link';
import { useT } from '@/lib/i18n';
import { JoinPoster } from '@/lib/JoinPoster';
import { useViewOnly } from '@/lib/OwnerGate';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

/** The owner's own join QR: reprint the counter poster, or add a customer by hand. */
export default function OwnerJoinQrPage() {
  const t = useT();
  const viewOnly = useViewOnly();
  const { data: shop } = useApi<Shop>('/owner/shop');

  if (!shop) return null;

  return (
    <main className="flex flex-col items-center gap-6 py-2">
      <div className="flex flex-wrap justify-center gap-3 print:hidden">
        <button type="button" className="btn" onClick={() => window.print()}>{t('print')}</button>
        {/* The join form, flagged so the owner's phone doesn't keep the card */}
        {!viewOnly && (
          <Link href={`/join/${shop.id}?owner=1`} className="btn-secondary">
            + {t('addCustomer')}
          </Link>
        )}
      </div>
      <JoinPoster shop={shop} />
    </main>
  );
}
