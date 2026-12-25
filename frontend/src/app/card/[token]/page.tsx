'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Themed, useTheme } from '@/designs/public';
import { Icon, Slots } from '@/designs/ui';
import { AddPhone } from '@/lib/AddPhone';
import { api } from '@/lib/api';
import { formatCardNumber } from '@/lib/cardName';
import { LangSwitch, useLang, useT, type Lang } from '@/lib/i18n';
import { PushButton } from '@/lib/PushButton';
import { QrCode } from '@/lib/qr';
import type { CustomerCard } from '@/lib/types';
import { LegalFooter, StampCard, stampsNeeded, stripUrl } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

const REFRESH_MS = 15_000; // pick up new stamps while the card is open at the counter

export default function CardPage() {
  const t = useT();
  const { setLang } = useLang();
  const router = useRouter();
  const { token } = useParams<{ token: string }>();
  const search = useSearchParams();
  const theme = useTheme();
  const query = theme ? `?theme=${theme}` : '';
  const { data: card, error, reload } = useApi<CustomerCard>(`/cards/${token}`);
  const [notice, setNotice] = useState('');
  const langApplied = useRef(false);
  const [isIos, setIsIos] = useState(true);
  const [walletBusy, setWalletBusy] = useState(false);

  // Google Wallet doesn't exist on iPhone.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value
  useEffect(() => setIsIos(/iPhone|iPad|iPod/.test(navigator.userAgent)), []);

  async function addToWallet() {
    setWalletBusy(true);
    try {
      const { url } = await api<{ url: string }>(`/cards/${token}/wallet`);
      window.location.href = url;
    } catch {
      setNotice(t('somethingWrong'));
      setWalletBusy(false);
    }
  }

  async function unsubscribe() {
    await api(`/cards/${token}/unsubscribe`, { method: 'POST' });
    setNotice(t('unsubscribed'));
    router.replace(`/card/${token}${query}`);
    reload();
  }

  useEffect(() => {
    const id = setInterval(reload, REFRESH_MS);
    return () => clearInterval(id);
  }, [reload]);

  useEffect(() => {
    if (!card) return;
    localStorage.setItem(`card:${card.shop.id}`, token);
    if (!langApplied.current) {
      langApplied.current = true;
      setLang(card.lang);
    }
  }, [card, token, setLang]);

  if (error) return <p className="p-6">{t('notFound')}</p>;
  if (!card) return null;

  async function deleteCard() {
    if (!card || !confirm(t('deleteConfirm'))) return;
    await api(`/cards/${token}`, { method: 'DELETE' });
    localStorage.removeItem(`card:${card.shop.id}`);
    alert(t('cardDeleted'));
    router.replace(`/join/${card.shop.id}${query}`);
  }

  const { shop } = card;
  const needed = stampsNeeded(shop);
  const number = card.number && `${t('cardNumber')} ${formatCardNumber(card.number)}`;
  const saveLang = (lang: Lang) => api(`/cards/${token}`, { method: 'PATCH', body: { lang } });
  return (
    <>
      {/* Home screen: shop name and logo as the app (React puts these in <head>). Also what
          lets iPhones turn on offer notifications. ?v= follows the shop's last change. */}
      <link rel="manifest" href={`/api/shops/${shop.id}/manifest.webmanifest`} />
      <link rel="apple-touch-icon" href={`/api/shops/${shop.id}/icon/180.png?v=${shop.stripVersion}`} />
      <meta name="apple-mobile-web-app-title" content={shop.name} />
      <Themed n={theme} shop={shop} onLang={saveLang}>
        <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
          {!theme && (
            <div className="flex justify-end">
              <LangSwitch onChange={saveLang} />
            </div>
          )}
          {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{notice}</p>}
          {search.get('unsubscribe') === '1' && card.optIn && !card.unsubscribed && (
            <div className="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
              <p>{t('stopOffersConfirm')}</p>
              <button type="button" className="btn" onClick={unsubscribe}>{t('stopOffers')}</button>
            </div>
          )}
          {theme ? (
            <section className="card">
              <div className="who">
                <h2>{card.name || t('appName')}</h2>
              </div>
              <p className="tally" data-wide={needed > 9 || undefined}>
                <b key={card.stamps}>{Math.min(card.stamps, needed)}</b> <i>/</i> <span>{needed}</span>
              </p>
              <Slots shop={shop} stamps={card.stamps} />
              {card.rewardReady && (
                <p className="bonus">
                  <Icon name="gift" />
                  <span>{t('rewardReady')}</span>
                </p>
              )}
              <div className="code">
                <QrCode value={card.scanCode} />
                {number && <p>{number}</p>}
                <p>{t('showAtCounter')}</p>
              </div>
            </section>
          ) : (
            <StampCard
              name={shop.name}
              logoSrc={shop.hasLogo ? `/api/shops/${shop.id}/logo` : undefined}
              look={shop.look}
              stamps={card.stamps}
              needed={needed}
              stripSrc={stripUrl(shop, card.stamps)}
              heading="h1"
            >
              {card.name && <p className="self-stretch text-center font-medium">{card.name}</p>}
              {card.rewardReady && (
                <p className="self-stretch rounded-lg p-3 text-center font-medium text-white" style={{ background: shop.color }}>
                  🎁 {t('rewardReady')}
                </p>
              )}
              <div className="rounded-xl bg-white p-2">
                <QrCode value={card.scanCode} className="w-52" />
              </div>
              {number && <p className="font-medium">{number}</p>}
              <p className="text-sm" style={{ color: shop.look.muted }}>{t('showAtCounter')}</p>
            </StampCard>
          )}
          {card.walletAvailable && !isIos && (
            <button type="button" disabled={walletBusy} onClick={addToWallet} className="btn rounded-full bg-black py-3">
              {t('addToWallet')}
            </button>
          )}
          {!card.hasPhone && !card.hasEmail && (
            <AddPhone
              token={token}
              onAdded={() => {
                setNotice(t('phoneAdded'));
                reload();
              }}
            />
          )}
          {card.pushKey && card.optIn && !card.unsubscribed && <PushButton token={token} vapidKey={card.pushKey} />}
          <p className="text-sm text-zinc-600">{t('saveCardHint')}</p>
          <button
            type="button"
            onClick={deleteCard}
            className={theme ? 'delete' : "inline-flex items-center gap-2 self-center rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-red-600/30 transition hover:bg-red-700 hover:shadow-lg active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"}
          >
            <svg aria-hidden="true" className={theme ? 'hidden' : 'size-5'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v6M14 11v6" />
            </svg>
            {t('deleteCard')}
          </button>
        </main>
        <LegalFooter />
      </Themed>
    </>
  );
}
