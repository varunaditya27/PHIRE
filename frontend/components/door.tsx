"use client";

import { useEffect, useRef, useState } from "react";
import { Lockup } from "@/components/brand";
import { FullPlate } from "@/components/print";
import { buttonClass } from "@/components/ui";

const KEY = "phire-opened";
const DEVELOPED = "phire-developed";

/** Runs before the first paint, so a tab that has been opened already never sees the door again. */
export const DOOR_SCRIPT = `try{const d=document.documentElement.dataset;sessionStorage.getItem("${KEY}")&&(d.opened="");localStorage.getItem("${DEVELOPED}")&&(d.developed="")}catch{}`;

/**
 * The cover of the record, once per tab, and developed in front of the person only the first time. It asks for nothing: PHIRE runs on one person's computer and its backend has no
 * accounts, so a password here would only look like protection. When it gains them, this is where they go.
 */
export function Door() {
  const [state, setState] = useState<"shut" | "lifting" | "open">("shut");
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (document.documentElement.dataset.opened !== undefined) return;
    const page = document.getElementById("page");
    page?.setAttribute("inert", "");
    button.current?.focus({ preventScroll: true });
    return () => page?.removeAttribute("inert");
  }, []);

  if (state === "open") return null;

  const open = () => {
    try {
      sessionStorage.setItem(KEY, "1");
      localStorage.setItem(DEVELOPED, "1");
    } catch {}
    document.getElementById("page")?.removeAttribute("inert");
    document.documentElement.dataset.opened = "";
    setState("lifting");
    // The sheet normally goes when it has finished folding; this is for a browser that never says so.
    setTimeout(() => setState("open"), 1600);
  };

  return (
    <div
      role="dialog"
      aria-label="PHIRE"
      data-lifting={state === "lifting" ? "" : undefined}
      onTransitionEnd={(e) => e.target === e.currentTarget && setState("open")}
      className="door print fixed inset-0 z-[60] overflow-hidden"
    >
      <FullPlate plate="heart" />
      <div aria-hidden="true" className="unrinsed absolute inset-0" />
      <div className="door-words gutter relative flex h-full flex-col justify-end pb-14 md:pb-20">
        <Lockup className="h-14 self-start md:h-24" />
        <p
          className="mt-7 max-w-md text-balance font-display text-2xl font-medium md:text-3xl"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          Your health record on one timeline.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ "--i": 2 } as React.CSSProperties}>
          <button ref={button} type="button" onClick={open} className={buttonClass("solid", "h-12 px-8 text-base")}>
            Open
          </button>
          <p className="text-sm text-ink-muted">Kept on this computer</p>
        </div>
      </div>
    </div>
  );
}
