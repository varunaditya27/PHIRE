"use client";

import { useEffect, useState } from "react";
import type { Step } from "@/lib/stages";
import { WorkingMark } from "@/components/brand";
import { Tick } from "@/components/ui";

/** Seconds spent on the current step, once it has taken long enough to wonder. */
function Elapsed() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return seconds >= 3 ? <span className="appear ml-2 tabular-nums text-ink-muted">{seconds}s</span> : null;
}

/** What the backend has done and is doing: finished steps are ticked, the last one is running. */
export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-1.5 text-sm" aria-live="polite">
      {steps.map((step, i) => {
        const running = i === steps.length - 1;
        return (
          <li key={step.stage} className="unfold-in grid grid-rows-[1fr]">
            <span
              className={`flex items-center gap-2.5 overflow-hidden transition-colors ${running ? "" : "text-ink-muted"}`}
            >
              {running ? <WorkingMark className="size-4 shrink-0" /> : <Tick className="shrink-0" />}
              <span>
                <span key={step.label} className="roll-up inline-block">
                  {step.label}
                </span>
                {running && <Elapsed key={step.stage} />}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
