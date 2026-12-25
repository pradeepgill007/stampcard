'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import type { ReactNode } from 'react';
import { CardActions } from '@/lib/CardActions';
import { ownerCardName, ownerCardNumber } from '@/lib/cardName';
import { LangSwitch, useT } from '@/lib/i18n';
import { LogoutButton } from '@/lib/LogoutButton';
import { OwnerGate } from '@/lib/OwnerGate';
import { SettingsButton } from '@/lib/SettingsButton';
import type { CardView, OwnerShop, Shop } from '@/lib/types';
import { ICON_GROUPS, stampsNeeded, stripUrl } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

const ICONS = {
  scan: 'M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10',
  stamp: 'M5 21h14M6 17h12v-1.5a2.5 2.5 0 0 0-2.5-2.5H14l.6-4.2a2.7 2.7 0 1 0-5.2 0L10 13H8.5A2.5 2.5 0 0 0 6 15.5z',
  customers: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8',
  offers: 'M4 10v4a1 1 0 0 0 1 1h2.5L15 19V5L7.5 9H5a1 1 0 0 0-1 1zM18.5 9a4 4 0 0 1 0 6M8 15l1 5h2.5',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v.01M20 20v.01M17 20v-1.5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  back: 'M19 12H5M11 6l-6 6 6 6',
  gift: 'M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5S10.5 3.5 8 3.5a2 2 0 0 0 0 4zM12 7.5s1.5-4 4-4a2 2 0 0 1 0 4z',
  print: 'M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z',
  plus: 'M12 5v14M5 12h14',
};

/** Stroke width, caps and joins come from the design's CSS. */
export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Header and tabs. `nav` says where the tabs sit: "top|dock" on phones, "bar|rail" on wide screens. */
export function Shell({
  n,
  nav,
  className,
  children,
}: {
  n: string;
  nav: string;
  className: string;
  children: React.ReactNode;
}) {
  const t = useT();
  // Not usePathname: /ownerN is a rewrite, so server and browser would see different paths.
  const segment = useSelectedLayoutSegment();
  // Also wakes the API on Render's free plan as soon as the app opens.
  const { data: shop, reload } = useApi<OwnerShop>('/owner/shop');
  const tab = (to: string | null, icon: keyof typeof ICONS, label: string) => (
    <Link href={`/owner${n}${to ? `/${to}` : ''}`} aria-current={segment === to ? 'page' : undefined} className="tab">
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  );

  return (
    <div className={className} data-nav={nav} data-screen={segment ?? 'stamp'}>
      <header className="top">
        <h1>{shop?.name}</h1>
        <div className="tools">
          <LangSwitch />
          <SettingsButton shop={shop} base={`/owner${n}`} />
          <LogoutButton />
        </div>
      </header>
      <nav className="tabs">
        {tab(null, 'stamp', t('stampScreen'))}
        {tab('customers', 'customers', t('customers'))}
        {tab('offers', 'offers', t('offers'))}
        {tab('qr', 'qr', t('joinQr'))}
      </nav>
      <OwnerGate shop={shop} reload={reload}>
        {children}
      </OwnerGate>
    </div>
  );
}

/** The count as a row of slots; the last one is the reward. Each design draws the slots its own way. */
export function Punches({ stamps, needed, mark }: { stamps: number; needed: number; mark?: ReactNode }) {
  return (
    <span className="punches" aria-hidden="true">
      {Array.from({ length: needed + 1 }, (_, i) => {
        const gift = i === needed;
        const on = i < stamps && !gift;
        return (
          <i key={i} data-on={on || (gift && stamps >= needed) || undefined} data-gift={gift || undefined} data-mark={(on && !!mark) || undefined}>
            {on && mark}
          </i>
        );
      })}
    </span>
  );
}

/** The stamp card itself: the same slots, large, in two rows, with the shop's logo or icon on each stamp. */
export function Slots({ shop, stamps }: { shop: Shop; stamps: number }) {
  const emoji = Object.assign({}, ...Object.values(ICON_GROUPS))[shop.stampIcon] as string | undefined;
  const mark =
    shop.logoStamp && shop.hasLogo ? (
      // eslint-disable-next-line @next/next/no-img-element -- served by our API
      <img src={`/api/shops/${shop.id}/logo?v=${shop.stripVersion}`} alt="" />
    ) : (
      emoji && <span>{emoji}</span>
    );
  return (
    <div className="slots" style={{ '--cols': shop.slots > 5 ? Math.ceil(shop.slots / 2) : shop.slots } as React.CSSProperties}>
      <Punches stamps={stamps} needed={stampsNeeded(shop)} mark={mark} />
    </div>
  );
}

/** One customer's card: who, how many stamps, the slots and the buttons. */
export function CardPanel({
  shop,
  view,
  contact,
  footnote,
  onChange,
  scanned,
  strip,
}: {
  shop: Shop;
  view: CardView;
  contact: (string | undefined)[];
  footnote?: string;
  onChange: (v: CardView) => void;
  scanned?: boolean;
  strip?: boolean; // the stamps as on the customer's card, instead of the design's own
}) {
  const t = useT();
  const { card } = view;
  const needed = stampsNeeded(shop);
  return (
    <section className="card">
      <div className="who">
        <h2>{ownerCardName(card, t)}</h2>
        {[ownerCardNumber(card, t), ...contact].map((c) => c && <p key={c}>{c}</p>)}
      </div>
      <p className="tally" data-wide={needed > 9 || undefined}>
        <b key={card.stamps}>{card.stamps}</b> <i>/</i> <span>{needed}</span>
      </p>
      {strip ? (
        // eslint-disable-next-line @next/next/no-img-element -- generated by our API
        <img src={stripUrl(shop, card.stamps)} alt="" className="aspect-[1032/470] w-full rounded-xl object-cover" />
      ) : (
        <Slots shop={shop} stamps={card.stamps} />
      )}
      {footnote && <p className="footnote">{footnote}</p>}
      <div className="actions">
        <CardActions view={view} onChange={onChange} scanned={scanned} />
      </div>
    </section>
  );
}
