'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { LangSwitch, useT, type Lang } from '@/lib/i18n';
import type { Shop } from '@/lib/types';
import { designs, themeClass } from '.';
import { art } from './art';
import { Icon } from './ui';

/** The theme in ?theme=, for the customer pages (/join, /card). null: the page keeps its normal look. */
export function useTheme() {
  const n = useSearchParams().get('theme');
  return n && Object.hasOwn(designs, n) ? n : null;
}

function Logo({ shop }: { shop: Shop }) {
  // eslint-disable-next-line @next/next/no-img-element -- served by our API
  return shop.hasLogo ? <img src={`/api/shops/${shop.id}/logo`} alt="" /> : <span aria-hidden="true">{shop.name.charAt(0)}</span>;
}

/** Header and colours around a customer page. Without a theme it adds nothing. */
export function Themed({
  n,
  shop,
  onLang,
  children,
}: {
  n: string | null;
  shop: Shop;
  onLang?: (l: Lang) => void;
  children: ReactNode;
}) {
  if (!n) return children;
  return (
    <div className={`${themeClass(n)} pub`}>
      <header className="top">
        <h1>{shop.name}</h1>
        <div className="tools">
          <LangSwitch onChange={onLang} />
        </div>
      </header>
      {children}
    </div>
  );
}

/** Top of the sign-up form. Customers see the theme's picture with the shop's logo in it, owners a way back. */
export function JoinIntro({ n, shop, owner }: { n: string; shop: Shop; owner: boolean }) {
  const t = useT();
  const Art = art[n];
  if (owner)
    return (
      <div>
        <Link href={`/owner${n}/qr`} className="back">
          <Icon name="back" />
          <span>{t('back')}</span>
        </Link>
        <h2>{t('addCustomer')}</h2>
      </div>
    );
  return (
    <div className="emblem">
      <Art shop={shop} />
      <Logo shop={shop} />
    </div>
  );
}
