'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Icon } from '@/designs/ui';
import { useT } from '@/lib/i18n';
import { JoinPoster } from '@/lib/JoinPoster';
import { useViewOnly } from '@/lib/OwnerGate';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

// Logic as in app/owner/qr/page.tsx. The poster itself is the same one /owner prints.
export default function OwnerJoinQrPage() {
  const t = useT();
  const viewOnly = useViewOnly();
  const { n } = useParams<{ n: string }>();
  const { data: shop } = useApi<Shop>('/owner/shop');

  if (!shop) return null;

  return (
    <main>
      <div className="poster-actions">
        <button type="button" className="btn" onClick={() => window.print()}>
          <Icon name="print" />
          <span>{t('print')}</span>
        </button>
        {/* The join form, flagged so the owner's phone doesn't keep the card */}
        {!viewOnly && (
          <Link href={`/join/${shop.id}?owner=1&theme=${n}`} className="btn-secondary">
            <Icon name="plus" />
            <span>{t('addCustomer')}</span>
          </Link>
        )}
      </div>
      <div className="sheet">
        <JoinPoster shop={shop} />
      </div>
    </main>
  );
}
