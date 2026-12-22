'use client';

import { useEffect, useState } from 'react';
import { api } from './api';
import { useT } from './i18n';

type State = 'unsupported' | 'ios-home' | 'off' | 'on' | 'blocked' | 'busy';

// applicationServerKey wants the VAPID key as bytes, not base64url text.
function keyBytes(base64url: string) {
  const b64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

const subscription = async () =>
  (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;

/** "Get offers on this phone": web push for customers without email or Google Wallet. */
export function PushButton({ token, vapidKey }: { token: string; vapidKey: string }) {
  const t = useT();
  const [state, setState] = useState<State>('busy');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // What this browser can do, and whether this phone is already on.
    async function detect(): Promise<State> {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        // iPhone Safari has push only for home-screen apps.
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
        return ios && !('standalone' in navigator && navigator.standalone) ? 'ios-home' : 'unsupported';
      }
      if (Notification.permission === 'denied') return 'blocked';
      const sub = await subscription();
      if (!sub) return 'off';
      // Re-send it, in case the server dropped it or the browser renewed it.
      void api(`/cards/${token}/push`, { body: sub.toJSON() }).catch(() => {});
      return 'on';
    }
    detect().then(setState);
  }, [token]);

  async function turnOn() {
    setState('busy');
    setFailed(false);
    try {
      await navigator.serviceWorker.register('/sw.js');
      if ((await Notification.requestPermission()) !== 'granted') return setState('blocked');
      const reg = await navigator.serviceWorker.ready; // subscribe() needs an active worker
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) });
      await api(`/cards/${token}/push`, { body: sub.toJSON() });
      setState('on');
    } catch (e) {
      console.error('push subscribe failed', e);
      setFailed(true);
      setState('off');
    }
  }

  async function turnOff() {
    setState('busy');
    const sub = await subscription();
    if (sub) {
      await api(`/cards/${token}/push`, { method: 'DELETE', body: { endpoint: sub.endpoint } }).catch(() => {});
      await sub.unsubscribe();
    }
    setState('off');
  }

  if (state === 'unsupported') return null;
  if (state === 'ios-home') return <p className="text-sm text-zinc-600">{t('pushIosHint')}</p>;
  if (state === 'blocked') return <p className="text-sm text-zinc-600">{t('pushBlocked')}</p>;
  if (state === 'on') {
    return (
      <p className="flex items-center justify-between gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-800">
        <span>🔔 {t('pushOn')}</span>
        <button type="button" className="link text-sm" onClick={turnOff}>{t('pushTurnOff')}</button>
      </p>
    );
  }
  return (
    <>
      <button type="button" disabled={state === 'busy'} onClick={turnOn} className="btn-secondary rounded-full py-3">
        🔔 {t('pushTurnOn')}
      </button>
      {failed && <p role="alert" className="text-sm text-red-700">{t('somethingWrong')}</p>}
    </>
  );
}
