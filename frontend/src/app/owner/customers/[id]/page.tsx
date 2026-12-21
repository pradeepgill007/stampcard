'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLang, useT, type Key } from '@/lib/i18n';
import { dateTime } from '@/lib/time';
import type { CardView, Shop } from '@/lib/types';
import { StampGrid } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

type Detail = CardView & {
  history: { id: string; type: 'stamp' | 'reward' | 'carryover'; count: number; at: string; undone: boolean }[];
};

const label: Record<Detail['history'][number]['type'], Key> = {
  stamp: 'evStamp',
  reward: 'evReward',
  carryover: 'evCarryover',
};

export default function CustomerPage() {
  const t = useT();
  const { lang } = useLang();
  const { id } = useParams<{ id: string }>();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const { data } = useApi<Detail>(`/owner/cards/${id}`);
  if (!shop || !data) return null;
  const { card, history } = data;

  return (
    <main className="flex flex-col gap-4">
      <Link href="/owner/customers" className="text-sm link">← {t('back')}</Link>
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
        <p className="text-lg font-semibold">{card.name}</p>
        <p className="text-sm text-zinc-600">{[card.phone, card.email].filter(Boolean).join(' · ')}</p>
        <StampGrid stamps={card.stamps} shop={shop} />
        <p className="text-sm text-zinc-600">
          {card.stamps} / {shop.slots} · {t('rewardsEarned')}: {card.rewards} · {t('joined')}:{' '}
          {dateTime(card.createdAt, lang)}
        </p>
      </section>
      <h2 className="font-semibold">{t('history')}</h2>
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white text-sm">
        {history.map((e) => (
          <li key={e.id} className={`flex justify-between p-3 ${e.undone ? 'text-zinc-400 line-through' : ''}`}>
            <span>
              {t(label[e.type])}
              {e.type === 'carryover' && ` (${e.count})`}
              {e.undone && ` · ${t('evUndone')}`}
            </span>
            <span>{dateTime(e.at, lang)}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
