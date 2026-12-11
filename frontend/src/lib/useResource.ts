import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';

export type Resource<T> =
  | { status: 'loading'; data?: T; error?: undefined }
  | { status: 'error'; data?: T; error: ApiError }
  | { status: 'success'; data: T; error?: undefined };

/**
 * Loads data when `key` changes and cancels the previous request, so a slow
 * response can never overwrite a newer one. `reload` refetches in place,
 * keeping the old data visible while the new data loads.
 */
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, key: string) {
  const [state, setState] = useState<Resource<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ status: 'loading', data: prev.data }));
    load(controller.signal).then(
      (data) => !controller.signal.aborted && setState({ status: 'success', data }),
      (err: unknown) => {
        if (controller.signal.aborted) return;
        const error = err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Something went wrong. Try again.');
        setState((prev) => ({ status: 'error', data: prev.data, error }));
      },
    );
    return () => controller.abort();
    // `load` is recreated every render; `key` is what identifies the request.
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}
