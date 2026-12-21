'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function QrCode({ value, className }: { value: string; className?: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(value, { type: 'svg', margin: 1 }).then(setSvg);
  }, [value]);
  return (
    <div
      role="img"
      aria-label="QR code"
      className={className}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
