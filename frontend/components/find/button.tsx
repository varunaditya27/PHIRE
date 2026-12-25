"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Search } from "lucide-react";

// Fetched the first time it is wanted, so it costs the pages nothing.
const load = () => import("./find").then((m) => m.Find);
const Find = dynamic(load, { ssr: false });

const never = () => () => {};
const isMac = () => /mac|iphone|ipad/i.test(navigator.userAgent);

/** Opens the finder. So does ⌘K, or Ctrl K, from anywhere. */
export function FindButton() {
  const [open, setOpen] = useState(false);
  const mac = useSyncExternalStore(never, isMac, () => true);

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      e.preventDefault();
      // Not over the cover, or a question that is waiting for an answer.
      const covered = document.documentElement.dataset.opened === undefined;
      if (!covered && !document.querySelector("dialog[open]")) setOpen(true);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onPointerEnter={load}
        aria-keyshortcuts="Meta+K Control+K"
        className="press flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-(--print)/90 text-sm text-ink lg:px-4"
      >
        <Search strokeWidth={1.75} aria-hidden="true" className="size-5 lg:size-4" />
        <span className="max-lg:sr-only">Find</span>
        <kbd aria-hidden="true" className="font-sans text-ink-muted max-lg:hidden pointer-coarse:hidden">
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      {open && <Find onClose={() => setOpen(false)} />}
    </>
  );
}
