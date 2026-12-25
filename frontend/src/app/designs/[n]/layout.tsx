'use client';

import { notFound, useParams } from 'next/navigation';
import { designs, themeClass } from '@/designs';
import { Shell } from '@/designs/ui';

// Design previews of the owner app: /owner1 to 4 (rewritten here in next.config.ts).
// Same screens and API calls as /owner. Once approved, it moves to /owner and this folder goes.
export default function DesignLayout({ children }: { children: React.ReactNode }) {
  const { n } = useParams<{ n: string }>();
  if (!designs[n]) notFound();
  return (
    <Shell n={n} nav="dock bar" className={themeClass(n)}>
      {children}
    </Shell>
  );
}
