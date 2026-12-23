'use client';

import { useParams, useRouter } from 'next/navigation';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, ApiError } from '@/lib/api';
import { LangSwitch, useLang, useT, type Key } from '@/lib/i18n';
import type { Shop } from '@/lib/types';
import { ShopHeader } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

type Field = 'name' | 'phone' | 'email' | 'optIn';
type Errors = Partial<Record<Field, Key>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same rule as normalizePhone in backend/src/phone.ts.
function validPhone(input: string) {
  // "+49 (0)151": the 0 in brackets is only dialled inside the country.
  let s = input.trim().replace(/^((?:\+|00)[\d\s]+)\(0\)/, '$1').replace(/[\s\-/().]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  else if (s.startsWith('0')) s = `+49${s.slice(1)}`;
  else if (!s.startsWith('+')) s = `+49${s}`;
  s = s.replace(/^\+490+/, '+49'); // "+49 0151": no German number has a 0 after +49
  return /^\+[1-9]\d{6,14}$/.test(s);
}

/** `submit` adds the "email or phone" rule, which only makes sense once both were seen. */
function validate(form: FormData, submit: boolean): Errors {
  const get = (f: Field) => String(form.get(f) ?? '').trim();
  const errors: Errors = {};
  if (!get('name')) errors.name = 'nameRequired';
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

export default function JoinPage() {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const { shopId } = useParams<{ shopId: string }>();
  const { data: shop, error: loadError } = useApi<Shop>(`/shops/${shopId}`);
  const [error, setError] = useState<Key | ''>('');
  const [busy, setBusy] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [recoverError, setRecoverError] = useState<Key | ''>('');
  const formRef = useRef<HTMLFormElement>(null);

  // Same phone already joined this shop: go straight to the card.
  useEffect(() => {
    const token = localStorage.getItem(`card:${shopId}`);
    if (token && !byOwner()) router.replace(`/card/${token}`);
  }, [shopId, router]);

  if (loadError) return <p className="p-6">{t('notFound')}</p>;
  if (!shop) return null;

  async function join(form: FormData) {
    const phone = String(form.get('phone') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const found = validate(form, true);
    setSubmitted(true);
    setErrors(found);
    const first = (['name', 'email', 'phone', 'optIn'] as const).find((f) => found[f]);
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
      if (byOwner()) return router.push('/owner/customers');
      localStorage.setItem(`card:${shopId}`, token);
      router.push(`/card/${token}`);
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

  async function recover(form: FormData) {
    const email = String(form.get('email') ?? '').trim();
    if (!email) return setRecoverError('emailRequired');
    if (!EMAIL.test(email)) return setRecoverError('invalidEmail');
    setRecoverError('');
    await api(`/shops/${shopId}/recover`, {
      body: { email: form.get('email') },
    });
    setLinkSent(true);
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6">
      <div className="flex justify-end">
        <LangSwitch />
      </div>
      <ShopHeader shop={shop} />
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
            ['name', 'yourName', 'text', 'given-name'],
            ['email', 'email', 'email', 'email'],
            ['phone', 'phone', 'tel', 'tel'],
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
        <button disabled={busy} className="btn" style={{ background: shop.color }}>
          {t('getCard')}
        </button>
      </form>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void recover(new FormData(e.currentTarget));
        }}
        className="flex flex-col gap-2 border-t border-zinc-200 pt-6 text-sm"
      >
        <p>{t('haveCard')}</p>
        {linkSent ? (
          <p role="status">{t('linkSent')}</p>
        ) : (
          <>
            <div className="flex gap-2">
              <input
                name="email"
                type="email"
                placeholder={t('email')}
                aria-label={t('email')}
                aria-invalid={!!recoverError}
                aria-describedby={recoverError ? 'recover-error' : undefined}
                onChange={() => setRecoverError('')}
                className={`input flex-1 ${invalidClass(!!recoverError)}`}
              />
              <button className="btn-secondary">{t('sendLink')}</button>
            </div>
            {recoverError && <FieldError id="recover-error">{t(recoverError)}</FieldError>}
          </>
        )}
      </form>
    </main>
  );
}
