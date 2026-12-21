'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';

/** GET `path`; sends the user to /login on 401. Call `reload()` after changes. */
export function useApi<T>(path: string | null) {
  const router = useRouter();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();

  const reload = useCallback(() => {
    if (!path) return;
    api<T>(path).then(setData, (e) => {
      if (e instanceof ApiError && e.status === 401) router.push('/login');
      else setError(e);
    });
  }, [path, router]);

  useEffect(reload, [reload]);
  return { data, error, reload };
}
