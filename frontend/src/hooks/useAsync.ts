import { useCallback, useEffect, useState, type DependencyList } from 'react';
import { ApiError } from '../api/client';

interface AsyncState<T> {
  data: T | undefined;
  error: string | null;
  loading: boolean;
}

/**
 * Runs `load` whenever `deps` change (and on `reload()`), tracking loading and
 * error state. Responses for stale requests are ignored.
 */
export function useAsync<T>(load: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<AsyncState<T>>({ data: undefined, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    load().then(
      (data) => current && setState({ data, error: null, loading: false }),
      (error: unknown) =>
        current &&
        setState((s) => ({
          ...s,
          loading: false,
          error: error instanceof ApiError ? error.message : 'Something went wrong. Please try again.',
        })),
    );
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- callers control re-runs through `deps`
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((update: (data: T | undefined) => T) => setState((s) => ({ ...s, data: update(s.data) })), []);

  return { ...state, reload, setData };
}
