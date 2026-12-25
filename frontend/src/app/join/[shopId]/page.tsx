'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { JoinIntro, Themed, useTheme } from '@/designs/public';
import { Icon } from '@/designs/ui';
import { api, ApiError } from '@/lib/api';
import { LangSwitch, useLang, useT, type Key } from '@/lib/i18n';
import { validPhone } from '@/lib/phone';
import type { Shop } from '@/lib/types';
import { ShopHeader } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

type Field = 'name' | 'phone' | 'email' | 'optIn';
type Errors = Partial<Record<Field, Key>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** `submit` adds the "email or phone" rule, which only makes sense once both were seen. */
function validate(form: FormData, submit: boolean): Errors {
  const get = (f: Field) => String(form.get(f) ?? '').trim();
  const errors: Errors = {};
  if (get('phone') && !validPhone(get('phone'))) errors.phone = 'invalidPhone';
  if (get('email') && !EMAIL.test(get('email'))) errors.email = 'invalidEmail';
  if (submit && !get('email') && !get('phone')) errors.email = 'emailRequired';
  if (submit && get('optIn') !== 'on') errors.optIn = 'optInRequired';
  return errors;
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span id={id} className="text-sm text-red-700">
      {children}
    </span>
  );
}

// Opened from the owner's "+ Add customer" button: the owner's phone must not keep the card.
const byOwner = () => new URLSearchParams(window.location.search).has('owner');

const invalidClass = (bad: boolean) => (bad ? 'border-red-600 focus:border-red-600 focus:ring-red-600' : '');

/** "By continuing you accept the {terms}…" with the two links filled in. */
function TermsLine() {
  const t = useT();
  const links: Record<string, ReactNode> = {
    '{terms}': <Link href="/agb" className="underline">{t('termsLink')}</Link>,
    '{privacy}': <Link href="/datenschutz" className="underline">{t('privacyLink')}</Link>,
  };
  return (
    <p className="text-center text-sm text-zinc-600">
      {t('termsLine')
        .split(/(\{\w+\})/)
        .map((part, i) => <Fragment key={i}>{links[part] ?? part}</Fragment>)}
    </p>
  );
}

export default function JoinPage() {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const theme = useTheme();
  const query = theme ? `?theme=${theme}` : '';
  const { shopId } = useParams<{ shopId: string }>();
  const { data: shop, error: loadError } = useApi<Shop>(`/shops/${shopId}`);
  const [error, setError] = useState<Key | ''>('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [isIos, setIsIos] = useState(true);

  // Google Wallet doesn't exist on iPhone.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value
  useEffect(() => setIsIos(/iPhone|iPad|iPod/.test(navigator.userAgent)), []);

  // Same phone already joined this shop: go straight to the card.
  useEffect(() => {
    const token = localStorage.getItem(`card:${shopId}`);
    if (token && !byOwner()) router.replace(`/card/${token}${query}`);
  }, [shopId, router, query]);

  if (loadError) return <p className="p-6">{t('notFound')}</p>;
  if (!shop) return null;

  const wallet = shop.walletAvailable && !isIos;
  // An owner adding a customer always fills in the form.
  const showForm = formOpen || byOwner();

  /** First button: a card without any details, straight into Google Wallet where that works. */
  async function joinWithoutDetails() {
    setBusy(true);
    setError('');
    let token: string;
    try {
      ({ token } = await api<{ token: string }>(`/shops/${shopId}/join`, { body: { lang } }));
    } catch {
      setError('somethingWrong');
      return setBusy(false);
    }
    localStorage.setItem(`card:${shopId}`, token);
    if (wallet) {
      try {
        const { url } = await api<{ url: string }>(`/cards/${token}/wallet`);
        window.location.href = url;
        return;
      } catch {
        // The card exists; its page shows it and has the Wallet button to try again.
      }
    }
    router.push(`/card/${token}${query}`);
  }

  async function join(form: FormData) {
    const phone = String(form.get('phone') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const found = validate(form, true);
    setSubmitted(true);
    setErrors(found);
    const first = (['email', 'phone', 'optIn'] as const).find((f) => found[f]);
    if (first) return formRef.current?.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
    setBusy(true);
    setError('');
    try {
      const { token } = await api<{ token: string }>(`/shops/${shopId}/join`, {
        body: {
          name: form.get('name'),
          phone,
          email,
          lang,
          optIn: form.get('optIn') === 'on',
        },
      });
      if (byOwner()) return router.push(`/owner${theme ?? ''}/customers`);
      localStorage.setItem(`card:${shopId}`, token);
      router.push(`/card/${token}${query}`);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      const field = (e as ApiError).body as { field?: string } | null;
      if (status === 409) {
        setErrors(field?.field === 'phone' ? { phone: 'phoneTaken' } : { email: 'emailTakenCustomer' });
      } else if (status === 400 && JSON.stringify(field).includes('phone')) {
        setErrors({ phone: 'invalidPhone' });
      } else {
        setError(status === 400 ? 'checkInput' : 'somethingWrong');
      }
      setBusy(false);
    }
  }

  // Before the first submit: check a field when it's left, and clear its error as it's fixed.
  // After: re-check everything on every change.
  function recheck(e: { target: EventTarget; currentTarget: HTMLFormElement }, onBlur: boolean) {
    const f = (e.target as HTMLInputElement).name as Field;
    const found = validate(new FormData(e.currentTarget), submitted);
    if (submitted) return setErrors(found);
    if (onBlur || errors[f]) setErrors((prev) => ({ ...prev, [f]: found[f] }));
  }

  return (
    <Themed n={theme} shop={shop}>
      <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
        {theme ? (
          <JoinIntro n={theme} shop={shop} owner={byOwner()} />
        ) : (
          <>
            <div className="flex justify-end">
              <LangSwitch />
            </div>
            <ShopHeader shop={shop} />
          </>
        )}
        {showForm ? (
          <>
            {!byOwner() && (
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setErrors({});
                  setSubmitted(false);
                  setError('');
                }}
                className={theme ? 'back' : 'btn-secondary btn-sm self-start'}
              >
                {theme ? <Icon name="back" /> : '←'} <span>{t('back')}</span>
              </button>
            )}
            <form
              ref={formRef}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void join(new FormData(e.currentTarget));
              }}
              onBlur={(e) => recheck(e, true)}
              onChange={(e) => recheck(e, false)}
              className="flex flex-col gap-4"
            >
              {(
                [
                  ['email', 'email', 'email', 'email'],
                  ['phone', 'phone', 'tel', 'tel'],
                  ['name', 'yourName', 'text', 'given-name'],
                ] as const
              ).map(([name, label, type, autoComplete]) => (
                <Fragment key={name}>
                  {name === 'phone' && (
                    <p className="flex items-center gap-3 text-sm uppercase text-zinc-500 before:h-px before:flex-1 before:bg-zinc-200 after:h-px after:flex-1 after:bg-zinc-200">
                      {t('or')}
                    </p>
                  )}
                  <div className="flex flex-col gap-1">
                    <input
                      name={name}
                      placeholder={t(label)}
                      aria-label={t(label)}
                      type={type}
                      maxLength={name === 'name' ? 80 : undefined}
                      autoComplete={autoComplete}
                      aria-invalid={!!errors[name]}
                      aria-describedby={errors[name] ? `${name}-error` : undefined}
                      className={`input ${invalidClass(!!errors[name])}`}
                    />
                    {errors[name] && <FieldError id={`${name}-error`}>{t(errors[name])}</FieldError>}
                  </div>
                </Fragment>
              ))}
              <label className="flex gap-2 text-sm">
                <input
                  name="optIn"
                  type="checkbox"
                  aria-invalid={!!errors.optIn}
                  aria-describedby={errors.optIn ? 'optIn-error' : undefined}
                  className="mt-1"
                />
                <span>{t('optIn')}</span>
              </label>
              {errors.optIn && <FieldError id="optIn-error">{t(errors.optIn)}</FieldError>}
              {error && (
                <p role="alert" className="text-red-700">
                  {t(error)}
                </p>
              )}
              <button disabled={busy} className="btn" style={theme ? undefined : { background: shop.color }}>
                {t('getCard')}
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <button
              type="button"
              disabled={busy}
              onClick={joinWithoutDetails}
              className={`btn rounded-full py-3 ${wallet ? 'bg-black' : ''}`}
              style={theme || wallet ? undefined : { background: shop.color }}
            >
              {t(wallet ? 'addToWallet' : 'getMyCard')}
            </button>
            <TermsLine />
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError('');
                setFormOpen(true);
              }}
              className="btn-secondary rounded-full py-3"
            >
              {t('createAccount')}
            </button>
            {error && (
              <p role="alert" className="text-red-700">
                {t(error)}
              </p>
            )}
          </div>
        )}
      </main>
    </Themed>
  );
}
