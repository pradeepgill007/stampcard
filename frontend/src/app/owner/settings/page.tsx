'use client';

import { ChangePassword } from '@/lib/ChangePassword';
import { useT } from '@/lib/i18n';

export default function SettingsPage() {
  const t = useT();
  return (
    <main>
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h2 className="text-xl font-semibold">{t('settings')}</h2>
        <ChangePassword />
      </div>
    </main>
  );
}
