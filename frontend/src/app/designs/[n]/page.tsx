'use client';

import { useParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import { art } from '@/designs/art';
import { CardPanel, Icon } from '@/designs/ui';
import { api } from '@/lib/api';
import { errorText } from '@/lib/CardActions';
import { useT } from '@/lib/i18n';
import { Scanner } from '@/lib/Scanner';
import type { CardView, Shop } from '@/lib/types';
import { useApi } from '@/lib/useApi';

// Logic as in app/owner/page.tsx.
export default function StampScreen() {
  const t = useT();
  const { n } = useParams<{ n: string }>();
  const { data: shop } = useApi<Shop>('/owner/shop');
  const [scanning, setScanning] = useState(false);
  const [view, setView] = useState<CardView | null>(null);
  const [error, setError] = useState('');

  const fail = useCallback((e: unknown) => setError(errorText(e, t)), [t]);

  const open = useCallback((v: CardView) => {
    setView(v);
    setError('');
  }, []);

  const onScan = useCallback(
    (code: string) => {
      setScanning(false);
      api<CardView>(`/owner/scan/${encodeURIComponent(code)}`).then((v) => open(v), fail);
    },
    [open, fail],
  );

  if (!shop) return null;
  const card = view?.card;
  const Art = art[n];

  return (
    <main data-state={scanning ? 'scanning' : card ? 'card' : 'idle'}>
      {error && <p role="alert">{error}</p>}

      {scanning ? (
        <div className="finder">
          <div className="lens">
            <Scanner onScan={onScan} />
          </div>
          <button type="button" className="btn-secondary" onClick={() => setScanning(false)}>
            {t('stopScan')}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="scan"
          onClick={() => {
            setView(null);
            setError('');
            setScanning(true);
          }}
        >
          {Art && <Art shop={shop} />}
          <span className="cta">
            <Icon name="scan" />
            <span>{t('scan')}</span>
          </span>
        </button>
      )}

      {card && (
        <CardPanel
          key={card.id}
          shop={shop}
          view={view}
          contact={[card.phone ?? card.email]}
          footnote={`${t('rewardsEarned')}: ${card.rewards}`}
          onChange={setView}
          scanned
        />
      )}
    </main>
  );
}
