'use client';

import Link from 'next/link';
import { useLang, useT } from '@/lib/i18n';
import { QrCode } from '@/lib/qr';
import type { Template } from '@/lib/types';
import { StampCard } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

/** Every master card with sample data: what the admin shows a shop before signing it up. */
export default function TemplatesPage() {
  const t = useT();
  const { lang } = useLang();
  const { data: templates } = useApi<Template[]>('/templates');

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <Link href="/admin" className="btn-secondary btn-sm self-start">← {t('back')}</Link>
      <h1 className="text-2xl font-semibold">{t('masterCards')}</h1>
      <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {templates?.map((x) => (
          <li key={x.key} className="flex flex-col gap-2">
            <StampCard
              name={x.name[lang]}
              look={x}
              stamps={6}
              needed={9}
              stripSrc={`/api/templates/${x.key}/strip.png`}
            >
              <div className="rounded-xl bg-white p-2">
                <QrCode value={`sample-${x.key}`} className="w-32" />
              </div>
            </StampCard>
          </li>
        ))}
      </ul>
    </main>
  );
}
