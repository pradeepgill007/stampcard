'use client';

import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';
import { useT } from './i18n';

/** Rear camera → first QR code found → onScan. jsQR works the same on iOS and Android. */
export function Scanner({ onScan }: { onScan: (text: string) => void }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let frame = 0;
    let done = false;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

    const tick = () => {
      const v = video.current;
      if (done || !v) return;
      if (v.readyState === v.HAVE_ENOUGH_DATA) {
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        ctx.drawImage(v, 0, 0);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        if (code?.data) {
          done = true;
          onScan(code.data);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    if (!navigator.mediaDevices) {
      // No camera API (e.g. plain http on a phone).
      queueMicrotask(() => setFailed(true));
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        stream = s;
        if (done || !video.current) return s.getTracks().forEach((tr) => tr.stop());
        video.current.srcObject = s;
        return video.current.play().then(() => {
          frame = requestAnimationFrame(tick);
        });
      })
      .catch(() => setFailed(true));

    return () => {
      done = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [onScan]);

  if (failed) return <p role="alert" className="text-red-700">{t('cameraError')}</p>;
  return <video ref={video} muted playsInline className="w-full rounded-lg bg-black" />;
}
