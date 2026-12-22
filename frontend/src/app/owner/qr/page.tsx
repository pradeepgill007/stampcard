'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { JoinPoster } from '@/lib/JoinPoster';
import type { Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

/** The owner's own join QR: reprint the counter poster, or copy the link for Instagram, website, WhatsApp. */
export default function OwnerJoinQrPage() {
  const t = useT();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const [copied, setCopied] = useState(false);

  if (!shop) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(shop!.joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard on plain http (e.g. testing over Wi-Fi): show the link to copy by hand.
      window.prompt(t('copyLink'), shop!.joinUrl);
    }
  }

  return (
    <main className="flex flex-col items-center gap-6 py-2">
      <div className="flex flex-wrap justify-center gap-3 print:hidden">
        <button type="button" className="btn" onClick={() => window.print()}>{t('print')}</button>
        <button type="button" className="btn-secondary" onClick={copy}>
          {copied ? `✓ ${t('linkCopied')}` : t('copyLink')}
        </button>
        {/* Same as on Customers: the join form, flagged so the owner's phone doesn't keep the card */}
        <Link href={`/join/${shop.id}?owner=1`} className="btn-secondary">
          + {t('addCustomer')}
        </Link>
      </div>
      <JoinPoster shop={shop} />
    </main>
  );
}
