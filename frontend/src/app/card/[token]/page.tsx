'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { LangSwitch, useLang, useT } from '@/lib/i18n';
import { QrCode } from '@/lib/qr';
import type { CustomerCard } from '@/lib/types';
import { LegalFooter, ShopHeader, StampGrid } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

const REFRESH_MS = 15_000; // pick up new stamps while the card is open at the counter

export default function CardPage() {
  const t = useT();
  const { setLang } = useLang();
  const router = useRouter();
  const { token } = useParams<{ token: string }>();
  const search = useSearchParams();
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

  // Double opt-in link from the join email.
  useEffect(() => {
    if (search.get('confirm') !== '1') return;
    api(`/cards/${token}/confirm-email`, { method: 'POST' }).then(() => {
      setNotice(t('emailConfirmedMsg'));
      router.replace(`/card/${token}`);
      reload();
    });
  }, [search, token, router, reload, t]);

  async function unsubscribe() {
    await api(`/cards/${token}/unsubscribe`, { method: 'POST' });
    setNotice(t('unsubscribed'));
    router.replace(`/card/${token}`);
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
    router.replace(`/join/${card.shop.id}`);
  }

  const { shop } = card;
  return (
    <>
      <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
        <div className="flex justify-end">
          <LangSwitch onChange={(lang) => api(`/cards/${token}`, { method: 'PATCH', body: { lang } })} />
        </div>
        {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{notice}</p>}
        {search.get('unsubscribe') === '1' && card.optIn && !card.unsubscribed && (
          <div className="flex flex-col gap-2 rounded-lg bg-white p-4 shadow-sm">
            <p>{t('stopOffersConfirm')}</p>
            <button type="button" className="btn" onClick={unsubscribe}>{t('stopOffers')}</button>
          </div>
        )}
        <ShopHeader shop={shop} />
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-medium">{card.name}</p>
          <StampGrid stamps={card.stamps} shop={shop} />
          <p className="text-sm text-zinc-600">
            {Math.min(card.stamps, shop.slots)} / {shop.slots} {t('stampsOf')} → {shop.reward}
          </p>
          {card.rewardReady && (
            <p className="rounded-lg p-3 font-medium text-white" style={{ background: shop.color }}>
              🎁 {t('rewardReady')}
            </p>
          )}
          {card.rewards > 0 && (
            <p className="text-sm text-zinc-600">
              {t('rewardsEarned')}: {card.rewards}
            </p>
          )}
        </section>
        <section className="flex flex-col items-center gap-2">
          <QrCode value={card.scanCode} className="w-56" />
          <p className="text-sm text-zinc-600">{t('showAtCounter')}</p>
        </section>
        {card.walletAvailable && !isIos && (
          <button type="button" disabled={walletBusy} onClick={addToWallet} className="btn rounded-full bg-black py-3">
            {t('addToWallet')}
          </button>
        )}
        <p className="text-sm text-zinc-600">{t('saveCardHint')}</p>
        {card.optIn && !card.unsubscribed && card.hasEmail && !card.emailConfirmed && (
          <p className="text-sm text-zinc-600">{t('confirmPending')}</p>
        )}
        {card.optIn && !card.unsubscribed && (
          <button
            type="button"
            className="self-center text-sm link"
            onClick={() => confirm(t('stopOffersConfirm')) && unsubscribe()}
          >
            {t('stopOffers')}
          </button>
        )}
        <button type="button" onClick={deleteCard} className="self-center text-sm text-red-700 link">
          {t('deleteCard')}
        </button>
      </main>
      <LegalFooter />
    </>
  );
}
