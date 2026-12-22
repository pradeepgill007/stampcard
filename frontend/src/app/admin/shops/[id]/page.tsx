'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useT, type Key } from '@/lib/i18n';
import type { Shop } from '@/lib/types';
import { ICON_GROUPS } from '@/lib/ui';
import { useApi } from '@/lib/useApi';

const MAX_LOGO_BYTES = 200_000;

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export default function ShopFormPage() {
  const t = useT();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  // Reuse the admin list; there are only ~10 shops.
  const { data: shops } = useApi<Shop[]>('/admin/shops');
  const shop = shops?.find((s) => s.id === id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isNew && !shop) return null;

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    const logo = form.get('logo') as File | null;
    if (logo?.size && logo.size > MAX_LOGO_BYTES) {
      setError(t('logoTooBig'));
      setBusy(false);
      return;
    }
    const password = String(form.get('ownerPassword') ?? '');
    const body = {
      name: form.get('name'),
      color: form.get('color'),
      slots: Number(form.get('slots')),
      reward: form.get('reward'),
      stampShape: form.get('stampShape'),
      stampIcon: form.get('stampIcon'),
      rewardIcon: form.get('rewardIcon'),
      ownerEmail: form.get('ownerEmail'),
      ...(password ? { ownerPassword: password } : {}),
    };
    try {
      const saved = await api<Shop>(isNew ? '/admin/shops' : `/admin/shops/${id}`, {
        method: isNew ? 'POST' : 'PATCH',
        body,
      });
      if (logo?.size) {
        await api(`/admin/shops/${saved.id}/logo`, {
          method: 'PUT',
          body: { dataUrl: await readAsDataUrl(logo) },
        });
      }
      router.push('/admin');
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      setError(
        status === 409 ? t('emailTaken') : status === 400 ? t('checkInput') : t('somethingWrong'),
      );
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-6">
      <Link href="/admin" className="text-sm link">
        ← {t('back')}
      </Link>
      <h1 className="text-2xl font-semibold">{isNew ? t('newShop') : t('editShop')}</h1>
      <form action={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          {t('shopName')}
          <input name="name" required maxLength={80} defaultValue={shop?.name} className="input" />
        </label>
        <label className="flex flex-col gap-1">
          {t('brandColor')}
          <input name="color" type="color" defaultValue={shop?.color ?? '#1976d2'} className="h-10 w-20" />
        </label>
        <label className="flex flex-col gap-1">
          {t('slots')}
          <select name="slots" defaultValue={shop?.slots ?? 10} className="input">
            {Array.from({ length: 15 }, (_, i) => i + 4).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          {t('reward')}
          <input name="reward" required maxLength={120} defaultValue={shop?.reward} className="input" />
        </label>
        <label className="flex flex-col gap-1">
          {t('stampShape')}
          <select name="stampShape" defaultValue={shop?.stampShape ?? 'circle'} className="input">
            {(['circle', 'rounded', 'square'] as const).map((s) => (
              <option key={s} value={s}>{t(s)}</option>
            ))}
          </select>
        </label>
        {(['stampIcon', 'rewardIcon'] as const).map((field) => (
          <label key={field} className="flex flex-col gap-1">
            {t(field)}
            <select name={field} defaultValue={shop?.[field] ?? ''} className="input">
              <option value="">{t('noIcon')}</option>
              {Object.entries(ICON_GROUPS).map(([group, icons]) => (
                <optgroup key={group} label={t(group as Key)}>
                  {Object.entries(icons).map(([key, emoji]) => (
                    <option key={key} value={key}>{emoji} {key.replace('-', ' ')}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        ))}
        <label className="flex flex-col gap-1">
          {t('logo')}
          <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" />
        </label>
        <label className="flex flex-col gap-1">
          {t('ownerEmail')}
          <input name="ownerEmail" type="email" required defaultValue={shop?.ownerEmail} className="input" />
        </label>
        <label className="flex flex-col gap-1">
          {isNew ? t('ownerPassword') : t('ownerPasswordKeep')}
          <input name="ownerPassword" type="password" minLength={8} required={isNew} autoComplete="new-password" className="input" />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={busy} className="btn">{t('save')}</button>
      </form>
    </main>
  );
}
