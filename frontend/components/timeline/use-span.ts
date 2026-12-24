import { useEffect, useRef, useState } from "react";

export type Span = readonly [from: number, to: number];

const DURATION = 520;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** The visible stretch of time, gliding to a new target so points travel along the axis instead of jumping. */
export function useSpan(from: number, to: number): Span {
  const [span, setSpan] = useState<Span>([from, to]);
  const current = useRef<Span>(span);

  useEffect(() => {
    const start = current.current;
    if (start[0] === from && start[1] === to) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - began) / DURATION));
      const k = ease(t);
      current.current = [start[0] + (from - start[0]) * k, start[1] + (to - start[1]) * k];
      setSpan(current.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [from, to]);

  return span;
}
