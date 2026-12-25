"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { ChartSpline, FileText, MessageCircleQuestion, Moon, ScanSearch, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { api, HealthStatus } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Lockup } from "@/components/brand";

const PAGES = [
  { name: "Timeline", href: "/", icon: ChartSpline },
  { name: "Ask", href: "/chat", icon: MessageCircleQuestion },
  { name: "Records", href: "/documents", icon: FileText },
  { name: "Evidence", href: "/search", icon: ScanSearch },
];

export const DISCLAIMER = "Not a medical device. Not for diagnosis or emergencies.";

/** Swaps the theme under a circle that grows from the button, where the browser can. */
function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();

  const swap = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);
    const box = event.currentTarget.getBoundingClientRect();
    root.style.setProperty("--x", `${box.x + box.width / 2}px`);
    root.style.setProperty("--y", `${box.y + box.height / 2}px`);
    root.dataset.staining = "";
    document
      .startViewTransition(() => {
        root.dataset.theme = next;
        setTheme(next);
      })
      .finished.finally(() => delete root.dataset.staining);
  };

  return (
    <button
      type="button"
      onClick={swap}
      aria-label="Switch between light and dark"
      className="press relative -mr-2.5 grid size-11 place-items-center overflow-hidden rounded text-band-muted hover:text-band-ink"
    >
      <Sun
        strokeWidth={1.75}
        className="col-start-1 row-start-1 size-5 -rotate-90 scale-50 opacity-0 transition-[rotate,scale,opacity] duration-500 ease-out dark:rotate-0 dark:scale-100 dark:opacity-100"
      />
      <Moon
        strokeWidth={1.75}
        className="col-start-1 row-start-1 size-5 transition-[rotate,scale,opacity] duration-500 ease-out dark:rotate-90 dark:scale-50 dark:opacity-0"
      />
    </button>
  );
}

/** Says which local service is down, and what that costs. Silent when everything runs. */
function ServiceNotice() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  useEffect(() => {
    // An unreachable backend is reported by the page itself, next to what it failed to load.
    api.health.check().then(setHealth, () => {});
  }, []);

  if (!health || health.status === "ok") return null;
  const problem = !health.database
    ? "The database is offline, so records can't be loaded."
    : !health.graph
      ? "The health graph is offline, so the timeline can't be loaded."
      : !health.ollama
        ? "The language model is offline. Start Ollama to ask questions."
        : "The search index is offline, so answers have no evidence to draw on.";
  return (
    <div role="status" className="unfold-in grid grid-rows-[1fr] bg-alert-soft text-sm text-alert">
      <p className="gutter w-full overflow-hidden py-2.5">{problem}</p>
    </div>
  );
}

/** The page names. One wash sits behind them and slides to whichever is current, so it never crosses over the letters. */
function PageNames({ active }: { active: number }) {
  const nav = useRef<HTMLElement>(null);
  const wash = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const place = (travel: boolean) => {
      const name = nav.current?.querySelector<HTMLElement>("[aria-current]");
      if (!nav.current || !wash.current) return;
      const { style } = wash.current;
      style.opacity = name ? "1" : "0";
      if (!name?.offsetWidth) return;
      const size = parseFloat(getComputedStyle(name).fontSize);
      style.transition = travel
        ? "translate var(--travel) var(--ease-travel), width var(--travel) var(--ease-travel)"
        : "none";
      style.height = `${size * 0.36}px`;
      style.top = `${name.offsetTop + name.offsetHeight - size * 0.52}px`;
      style.width = `${name.offsetWidth}px`;
      style.translate = `${name.offsetLeft}px 0`;
      nav.current.dataset.placed = "";
    };
    place(nav.current?.dataset.placed !== undefined);
    // Fonts arriving or the window changing size move the names; the wash goes along without a journey.
    let first = true;
    const resized = new ResizeObserver(() => {
      if (!first) place(false);
      first = false;
    });
    resized.observe(nav.current!);
    return () => resized.disconnect();
  }, [active]);

  return (
    <nav
      ref={nav}
      aria-label="Pages"
      className="relative isolate hidden -translate-y-1 items-baseline gap-5 md:flex lg:gap-10"
    >
      <span ref={wash} aria-hidden="true" className="absolute left-0 -z-20 h-3 origin-left bg-band-wash opacity-0" />
      {PAGES.map((page, i) => (
        <Link
          key={page.href}
          href={page.href}
          aria-current={i === active ? "page" : undefined}
          className={cn(
            "pagename font-display text-2xl font-medium transition-colors duration-(--settle) lg:text-3xl",
            i === active ? "text-band-ink" : "text-band-dim hover:text-band-ink",
          )}
        >
          {page.name}
        </Link>
      ))}
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = PAGES.findIndex((p) => p.href === pathname);

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#content"
        className="fixed left-4 top-2 z-50 -translate-y-16 rounded bg-band-ink px-4 py-2 text-sm text-band transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>

      <ServiceNotice />

      {/* 40px of air at the top of the page, which scrolls away and leaves the 64px row in place. */}
      <header className="z-30 bg-band text-band-ink md:sticky md:-top-10 md:pt-10">
        <div className="gutter flex h-14 items-center justify-between md:grid md:h-16 md:grid-cols-[1fr_auto_1fr]">
          {/* The two are nudged onto one baseline. */}
          <Link href="/" className="group w-fit md:translate-y-1">
            <Lockup className="h-7" />
          </Link>
          <PageNames active={active} />
          <div className="justify-self-end">
            <ThemeSwitch />
          </div>
        </div>
      </header>

      <main id="content" className="flex flex-1 flex-col">
        {children}
      </main>

      <nav
        aria-label="Pages"
        className="fixed inset-x-0 bottom-0 z-40 bg-band pb-[env(safe-area-inset-bottom)] text-band-ink md:hidden"
      >
        <div className="relative grid h-16 grid-cols-4">
          <span
            aria-hidden="true"
            className="absolute left-0 top-0 grid w-1/4 justify-center transition-[translate] duration-(--travel) ease-(--ease-travel)"
            style={{ translate: `${Math.max(active, 0) * 100}% 0`, opacity: active < 0 ? 0 : 1 }}
          >
            <span className="h-0.5 w-10 bg-band-stain" />
          </span>
          {PAGES.map((page, i) => (
            <Link
              key={page.href}
              href={page.href}
              aria-current={i === active ? "page" : undefined}
              className={cn(
                "press flex flex-col items-center justify-center gap-1 text-xs",
                i === active ? "text-band-ink" : "text-band-muted",
              )}
            >
              <page.icon
                className={cn("size-5 transition-colors duration-(--settle)", i === active && "text-band-stain")}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              {page.name}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

/**
 * The rest of the dark strip: the controls this page is about, centred under the page names.
 * On a phone it also carries the page's title; on a wider screen the header already says it,
 * unless the page isn't in the header (an error, a missing page).
 */
export function Band({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <ViewTransition name="band" share="travel band" default="none">
      <div className="bg-band text-band-ink">
        <div className="gutter pb-6 pt-4 md:pb-5 md:pt-3">
          <h1 className={cn("font-display text-3xl font-medium", PAGES.some((p) => p.name === title) && "md:sr-only")}>
            {title}
          </h1>
          {children && <div className="max-md:mt-4 md:flex md:flex-col md:items-center">{children}</div>}
        </div>
      </div>
    </ViewTransition>
  );
}

export function Body({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className={cn("gutter flex w-full flex-1 flex-col", className)}>{children}</div>
    </ViewTransition>
  );
}

export function Footer() {
  return <p className="mt-auto pb-8 pt-16 text-xs text-ink-muted">{DISCLAIMER}</p>;
}
