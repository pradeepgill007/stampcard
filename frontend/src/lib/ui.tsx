'use client';

import Link from 'next/link';
import { useT } from './i18n';
import type { Shop } from './types';

export function ShopHeader({ shop }: { shop: Shop }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      {shop.hasLogo && (
        // eslint-disable-next-line @next/next/no-img-element -- served by our API
        <img src={`/api/shops/${shop.id}/logo`} alt="" className="max-h-16" />
      )}
      <h1 className="text-2xl font-semibold" style={{ color: shop.color }}>
        {shop.name}
      </h1>
    </div>
  );
}

export function StampGrid({ stamps, shop }: { stamps: number; shop: Shop }) {
  return (
    <div
      className="grid grid-cols-6 gap-2"
      role="img"
      aria-label={`${Math.min(stamps, shop.slots)} / ${shop.slots}`}
    >
      {Array.from({ length: shop.slots }, (_, i) => (
        <span
          key={i}
          className="aspect-square rounded-full border-2"
          style={{
            borderColor: shop.color,
            background: i < stamps ? shop.color : 'transparent',
          }}
        />
      ))}
    </div>
  );
}

export function LegalFooter() {
  const t = useT();
  return (
    <footer className="mt-auto flex justify-center gap-4 p-4 text-sm text-zinc-600">
      <Link href="/impressum" className="link">{t('impressum')}</Link>
      <Link href="/datenschutz" className="link">{t('privacy')}</Link>
    </footer>
  );
}
