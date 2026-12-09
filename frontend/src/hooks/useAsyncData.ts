import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

interface AsyncState<T> {
  data: T | undefined;
  error: unknown;
  isLoading: boolean;
  isRefreshing: boolean;
}

export function useAsyncData<T>(
  loader: () => Promise<T>,
  options: { refetchOnFocus?: boolean } = {},
) {
  const { refetchOnFocus = false } = options;
  const [state, setState] = useState<AsyncState<T>>({
    data: undefined,
    error: undefined,
    isLoading: true,
    isRefreshing: false,
  });
  const requestId = useRef(0);

  const run = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent') => {
      const id = ++requestId.current;
      setState((s) => ({
        ...s,
        error: undefined,
        isLoading: mode === 'initial' || (mode === 'silent' && s.data === undefined),
        isRefreshing: mode === 'refresh',
      }));
      try {
        const data = await loader();
        if (id === requestId.current) {
          setState({ data, error: undefined, isLoading: false, isRefreshing: false });
        }
      } catch (error) {
        if (id === requestId.current) {
          setState((s) => ({ ...s, error, isLoading: false, isRefreshing: false }));
        }
      }
    },
    [loader],
  );

  useEffect(() => {
    run('initial');
  }, [run]);

  const hasFocusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!refetchOnFocus) return;
      if (hasFocusedOnce.current) run('silent');
      hasFocusedOnce.current = true;
    }, [refetchOnFocus, run]),
  );

  return {
    ...state,
    reload: useCallback(() => run('initial'), [run]),
    refresh: useCallback(() => run('refresh'), [run]),
    revalidate: useCallback(() => run('silent'), [run]),
  };
}
