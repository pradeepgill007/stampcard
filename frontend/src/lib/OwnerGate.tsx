'use client';

import { useRouter } from 'next/navigation';
import { createContext, useContext, type ReactNode } from 'react';
import { api } from './api';
import { ChangePassword } from './ChangePassword';
import { useT } from './i18n';
import type { OwnerShop } from './types';

const ViewOnly = createContext(false);
/** The admin is looking at this owner's app. The API refuses changes; screens hide the buttons for them. */
export const useViewOnly = () => useContext(ViewOnly);

/** Around the owner's screens: the admin's view-only banner, and choosing a password after a reset. */
export function OwnerGate({
  shop,
  reload,
  children,
}: {
  shop?: OwnerShop;
  reload: () => void;
  children: ReactNode;
}) {
  const t = useT();
  const router = useRouter();

  if (shop?.mustChangePassword) {
    return (
      <main className="flex flex-col">
        <ChangePassword forced onChanged={reload} />
      </main>
    );
  }
  return (
    <ViewOnly value={!!shop?.viewOnly}>
      {shop?.viewOnly && (
        <div role="status" className="col-span-full flex items-center justify-between gap-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-950 print:hidden">
          <span>{t('viewOnlyBanner')}</span>
          <button
            type="button"
            className="btn btn-sm shrink-0"
            onClick={() =>
              api('/auth/view', { method: 'DELETE' }).then(() => router.push(`/admin/shops/${shop.id}/support`))
            }
          >
            {t('endView')}
          </button>
        </div>
      )}
      {children}
    </ViewOnly>
  );
}
