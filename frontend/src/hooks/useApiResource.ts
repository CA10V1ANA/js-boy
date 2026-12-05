import { useEffect, useState } from 'react';
import { api } from '../services/api';

type Result<T> =
  | { status: 'ready'; data: T; error?: never }
  | { status: 'error'; data?: never; error: unknown };

export function useApiResource<T>(path: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ path: string; attempt: number; result: Result<T> }>();

  useEffect(() => {
    setResponse(undefined);
    if (!path) return;
    const controller = new AbortController();
    const config = { signal: controller.signal, suppressErrorToast: true };
    void api.get<T>(path, config).then(({ data }) => {
      if (!config.signal.aborted) setResponse({ path, attempt, result: { status: 'ready', data } });
    }).catch((error: unknown) => {
      if (!config.signal.aborted) setResponse({ path, attempt, result: { status: 'error', error } });
    });
    return () => controller.abort();
  }, [path, attempt]);

  const reload = () => setAttempt((current) => current + 1);
  const result = response && response.path === path && response.attempt === attempt ? response.result : undefined;
  return { ...(result ?? { status: 'loading' as const, data: undefined, error: undefined }), reload };
}
