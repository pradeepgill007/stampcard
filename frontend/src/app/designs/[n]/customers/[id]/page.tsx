'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CardPanel, Icon } from '@/designs/ui';
import { useLang, useT, type Key } from '@/lib/i18n';
import { dateTime } from '@/lib/time';
import type { CardView, Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

type Detail = CardView & {
  history: { id: string; type: 'stamp' | 'reward' | 'carryover'; count: number; at: string; undone: boolean }[];
};

const label: Record<Detail['history'][number]['type'], Key> = {
  stamp: 'evStamp',
  reward: 'evReward',
  carryover: 'evCarryover',
};

// Logic as in app/owner/customers/[id]/page.tsx.
export default function CustomerPage() {
  const t = useT();
  const { lang } = useLang();
  const { n, id } = useParams<{ n: string; id: string }>();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const { data, reload } = useApi<Detail>(`/owner/cards/${id}`);
  if (!shop || !data) return null;
  const { card, history } = data;

  return (
    <main data-state="detail">
      <Link href={`/owner${n}/customers`} className="back">
        <Icon name="back" />
        <span>{t('back')}</span>
      </Link>
      <CardPanel shop={shop} view={data} contact={[card.phone, card.email]} onChange={reload} strip={n !== '1'} />
      <section className="history">
        <h2>{t('history')}</h2>
        <ul>
          {history.map((e) => (
            <li key={e.id} data-type={e.type} data-undone={e.undone || undefined}>
              <span>
                {t(label[e.type])}
                {e.type === 'carryover' && ` (${e.count})`}
                {e.undone && ` · ${t('evUndone')}`}
              </span>
              <time dateTime={e.at}>{dateTime(e.at, lang)}</time>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
