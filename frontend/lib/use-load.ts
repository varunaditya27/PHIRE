import { useCallback, useEffect, useState } from "react";

type State<T> = { data: T | null; error: string | null };

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Loads once on mount, and again on `retry`. `load` must be stable (defined outside the component). */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ data: null, error: null });
  const run = useCallback(
    () =>
      load().then(
        (data) => setState({ data, error: null }),
        (err) => setState({ data: null, error: messageOf(err) }),
      ),
    [load],
  );
  useEffect(() => void run(), [run]);
  const retry = () => {
    setState({ data: null, error: null });
    void run();
  };
  return { ...state, retry };
}
