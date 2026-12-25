"use client";

import Link from "next/link";
import { ChevronDown, Copy } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { Claim } from "@/lib/api";
import { readableDates } from "@/lib/dates";
import { hostOf, isKept, segmentAnswer, strength, verdict } from "@/lib/claims";
import { cn } from "@/lib/utils";
import { Tick } from "@/components/ui";

const after = (i: number, ms = 0) => ({ "--i": i, "--after": `${ms}ms` }) as React.CSSProperties;

/** Holds the last three words of a sentence together, so an answer never ends on a line of one word. */
const keepEnd = (text: string) => text.replace(/ (\S{1,12}) (\S{1,12})$/, "\u00a0$1\u00a0$2");

export function Sources({ claim }: { claim: Claim }) {
  return (
    <>
      {claim.source_filenames?.map((name) => (
        <Link
          key={name}
          href={`/documents#${encodeURIComponent(name)}`}
          className="textlink block w-fit max-w-full truncate text-stain"
        >
          {name}
        </Link>
      ))}
      {claim.source_url && (
        <a
          href={claim.source_url}
          target="_blank"
          rel="noreferrer"
          className="textlink block w-fit max-w-full truncate text-stain"
        >
          {hostOf(claim.source_url)}
        </a>
      )}
    </>
  );
}

function CopyAnswer({ content, cited }: { content: string; cited: Claim[] }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const sources = cited.map(
      (c, i) => `${i + 1}. ${[...(c.source_filenames ?? []), c.source_url].filter(Boolean).join(", ") || verdict(c)}`,
    );
    await navigator.clipboard.writeText(
      sources.length ? `${readableDates(content)}\n\nSources\n${sources.join("\n")}` : readableDates(content),
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="press inline-flex items-center gap-1.5 text-ink-muted hover:text-ink"
    >
      {copied ? <Tick /> : <Copy className="size-4" strokeWidth={1.75} aria-hidden="true" />}
      <span key={String(copied)} className={copied ? "roll-up" : "appear"} aria-live="polite">
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

/** An answer whose every sentence is numbered to the source beside it. `fresh` plays the arrival once. */
export function Answer({ content, claims, fresh }: { content: string; claims: Claim[]; fresh: boolean }) {
  const { segments, cited } = useMemo(() => segmentAnswer(content, claims), [content, claims]);
  const dropped = claims.filter((c) => !isKept(c));
  const [lit, setLit] = useState(0);
  const [open, setOpen] = useState(false);
  const id = useId();

  const point = (n: number) => ({ onPointerEnter: () => setLit(n), onPointerLeave: () => setLit(0) });

  return (
    <div className="spine gap-y-7 xl:grid-rows-[auto_1fr]">
      <div className="md:col-start-2">
        <p className="text-pretty text-lg">
          {segments.map((s, i) =>
            s.claim ? (
              <span key={i} className={fresh ? "appear" : undefined} style={after(i)} {...point(s.n)}>
                <span className={cn("stain", fresh && "stain-in")} style={after(i, 220)} data-lit={lit === s.n}>
                  {keepEnd(readableDates(s.text))}
                </span>
                <a
                  href={`#${id}-${s.n}`}
                  onFocus={() => setLit(s.n)}
                  onBlur={() => setLit(0)}
                  aria-label={`Source ${s.n}`}
                  className="px-1 align-super text-xs font-semibold leading-none text-mark"
                >
                  {s.n}
                </a>{" "}
              </span>
            ) : (
              <span key={i} className={fresh ? "appear" : undefined} style={after(i)}>
                {keepEnd(readableDates(s.text))}{" "}
              </span>
            ),
          )}
        </p>
      </div>

      {cited.length > 0 && (
        <ol
          className="space-y-5 text-sm max-xl:border-t max-xl:border-line max-xl:pt-6 md:col-start-2 xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:pt-1"
          aria-label="Sources"
        >
          {cited.map((claim, i) => (
            <li
              key={i}
              id={`${id}-${i + 1}`}
              className={cn(
                "grid scroll-mt-32 grid-cols-[1.25rem_minmax(0,1fr)] transition-opacity duration-(--settle)",
                fresh && "appear",
                lit && lit !== i + 1 ? "opacity-45" : "",
              )}
              style={after(i, 420)}
              {...point(i + 1)}
            >
              <span className="font-semibold text-mark">{i + 1}</span>
              <div>
                <Sources claim={claim} />
                <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink-muted">
                  <span>{verdict(claim)}</span>
                  {/* Worth a word only when the backing is less than strong. */}
                  {claim.confidence !== null && strength(claim.confidence) !== "Strong" && (
                    <span>{strength(claim.confidence)} support</span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className={cn("text-sm md:col-start-2", fresh && "appear")} style={after(segments.length, 300)}>
        <div className="flex items-center gap-6">
          <CopyAnswer content={content} cited={cited} />
          {dropped.length > 0 && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`${id}-dropped`}
              onClick={() => setOpen(!open)}
              className="press inline-flex items-center gap-1.5 text-ink-muted hover:text-ink"
            >
              {dropped.length} {dropped.length === 1 ? "statement" : "statements"} left out
              <ChevronDown
                strokeWidth={1.75}
                aria-hidden="true"
                className={cn(
                  "size-4 transition-[rotate] duration-(--settle) ease-(--ease-settle)",
                  open && "rotate-180",
                )}
              />
            </button>
          )}
        </div>
        {dropped.length > 0 && (
          <div id={`${id}-dropped`} className="unfold" data-open={open}>
            <ul>
              {dropped.map((claim, i) => (
                <li
                  key={i}
                  className="mt-4 grid gap-x-6 gap-y-1 border-t border-line pt-4 md:grid-cols-[minmax(0,1fr)_14rem]"
                >
                  <p>{readableDates(claim.statement)}</p>
                  <div className="text-ink-muted">
                    {isKeptStatus(claim) ? "Weak evidence" : verdict(claim)}
                    {claim.status === "CONFLICTING" && <Sources claim={claim} />}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

const isKeptStatus = (c: Claim) => c.status === "SUPPORTED" || c.status === "DERIVED";
