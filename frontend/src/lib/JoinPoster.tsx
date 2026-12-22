'use client';

import { QrCode } from './qr';
import type { Shop } from './types';

/** Printable counter poster: logo, name and the QR customers scan to join. Admin and owner both show it. */
export function JoinPoster({ shop }: { shop: Shop }) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      {shop.hasLogo && (
        // eslint-disable-next-line @next/next/no-img-element -- served by our API
        <img src={`/api/shops/${shop.id}/logo`} alt="" className="max-h-24" />
      )}
      <h1 className="text-3xl font-semibold" style={{ color: shop.color }}>{shop.name}</h1>
      <QrCode value={shop.joinUrl} className="w-72" />
      <p className="text-xs break-all text-zinc-500 print:hidden">{shop.joinUrl}</p>
      <p className="text-xl">Scannen und digitale Stempelkarte holen</p>
      <p className="text-lg text-zinc-600">Scan to get your digital stamp card</p>
    </div>
  );
}
