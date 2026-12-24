import { useCallback, useEffect, useState } from "react";

type State<T> = { data: T | null; error: string | null };

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

const kept = new Map<unknown, unknown>();

/**
 * Loads on mount, and again on `retry`. `load` must be stable (defined outside the component).
 * With `keep`, reopening the page shows the last data at once and replaces it when the fresh data arrives.
 */
export function useLoad<T>(load: () => Promise<T>, { keep = false } = {}) {
  const [state, setState] = useState<State<T>>(() => ({
    data: (kept.get(load) as T | undefined) ?? null,
    error: null,
  }));
  const run = useCallback(
    () =>
      load().then(
        (data) => {
          if (keep) kept.set(load, data);
          setState({ data, error: null });
        },
        (err) => setState({ data: null, error: messageOf(err) }),
      ),
    [load, keep],
  );
  useEffect(() => void run(), [run]);
  const retry = () => {
    setState({ data: null, error: null });
    void run();
  };
  return { ...state, retry };
}
