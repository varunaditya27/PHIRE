"use client";

import { useState } from "react";
import { api, type Claim, type EvidenceCitation } from "@/lib/api";
import { readableDates } from "@/lib/dates";
import { strength, verdict } from "@/lib/claims";
import { cn } from "@/lib/utils";
import { messageOf } from "@/lib/use-load";
import { Sources } from "@/components/ask/answer";
import { Band, Body, Footer } from "@/components/shell";
import { Button, Choice, Problem } from "@/components/ui";

type Mode = "search" | "check";

const MODES = [
  { value: "search" as const, label: "Search" },
  { value: "check" as const, label: "Check a statement" },
];
const FIELD = {
  search: {
    label: "Search records and references",
    placeholder: "Try LDL cholesterol",
    action: "Search",
    about: "Searches your records and the medical references stored on this computer.",
  },
  check: {
    label: "Statement to check",
    placeholder: "Try “My last HbA1c was under 6%”",
    action: "Check",
    about: "Compares one statement with your records and references.",
  },
};
const PAGE = 5;
const MOST = 20;

const COMMON = new Set(
  "the and for was were are with what when how has have had from that this not does did last most recent".split(" "),
);

/** Marks the words of the query inside a passage. */
function Passage({ text, query }: { text: string; query: string }) {
  const words = query.match(/[\p{L}\p{N}]+/gu)?.filter((w) => w.length > 2 && !COMMON.has(w.toLowerCase())) ?? [];
  if (!words.length) return <>{text}</>;
  const word = `(?:${words.join("|")})[\\p{L}\\p{N}]*`;
  const parts = text.split(new RegExp(`(?<![\\p{L}\\p{N}])((?:${word})(?:\\s+(?:${word}))*)`, "giu"));
  return parts.map((part, i) =>
    i % 2 ? (
      <mark key={i} style={{ "--i": i } as React.CSSProperties}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/** A passage, folded to a few lines when it runs long. */
function Excerpt({ text, query }: { text: string; query: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 520;
  return (
    <div className="max-w-3xl">
      <p className={cn("text-pretty whitespace-pre-line", long && !open && "line-clamp-5")}>
        <Passage text={text} query={query} />
      </p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="textlink mt-2 text-sm text-ink-muted"
        >
          {open ? "Show less" : "Show the whole passage"}
        </button>
      )}
    </div>
  );
}

export function Evidence() {
  const [mode, setMode] = useState<Mode>("search");
  const [text, setText] = useState({ search: "", check: "" });
  const [busy, setBusy] = useState<Mode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<{ query: string; asked: number; results: EvidenceCitation[] } | null>(null);
  const [checked, setChecked] = useState<Claim | null>(null);
  const field = FIELD[mode];

  const run = async (which: Mode, query: string, topK = PAGE) => {
    if (!query || busy) return;
    setBusy(which);
    setError(null);
    try {
      if (which === "search") setFound({ query, asked: topK, results: await api.evidence.search(query, topK) });
      else setChecked((await api.evidence.verify(query)).claim);
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(null);
  };

  return (
    <>
      <Band title="Evidence">
        <div className="w-fit">
          <Choice
            label="What to do"
            options={MODES}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
          />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(mode, text[mode].trim());
          }}
          className="mt-7 flex w-full items-center md:max-w-xl lg:max-w-[calc(100%-31rem)] gap-3 border-b border-ink-muted pb-2 transition-colors focus-within:border-ink"
        >
          <input
            key={mode}
            type={mode === "search" ? "search" : "text"}
            aria-label={field.label}
            value={text[mode]}
            onChange={(e) => setText({ ...text, [mode]: e.target.value })}
            placeholder={field.placeholder}
            className="appear min-w-0 flex-1 bg-transparent font-display text-2xl font-medium outline-none placeholder:text-ink-muted/70 [&::-webkit-search-cancel-button]:hidden"
          />
          <Button look="solid" type="submit" busy={busy === mode} disabled={!text[mode].trim()} className="h-10 px-4">
            {field.action}
          </Button>
        </form>
      </Band>

      <Body className="pt-10">
        {error && <Problem message={error} />}
        {!error &&
          mode === "search" &&
          (found ? (
            <Results
              {...found}
              busy={busy === "search"}
              onMore={() => run("search", found.query, Math.min(MOST, found.asked + PAGE))}
            />
          ) : (
            <p className="indent text-ink-muted">{field.about}</p>
          ))}
        {!error &&
          mode === "check" &&
          (checked ? (
            <Verdict key={checked.statement} claim={checked} />
          ) : (
            <p className="indent text-ink-muted">{field.about}</p>
          ))}
        <Footer />
      </Body>
    </>
  );
}

function Results({
  query,
  asked,
  results,
  busy,
  onMore,
}: {
  query: string;
  asked: number;
  results: EvidenceCitation[];
  busy: boolean;
  onMore: () => void;
}) {
  if (!results.length) return <p className="indent">Nothing matches “{query}”.</p>;
  return (
    <div className={`transition-opacity duration-(--settle) ${busy ? "opacity-50" : ""}`}>
      <ol className="border-b border-line">
        {results.map((r, i) => (
          <li
            key={`${query}-${r.evidence_passage_id}`}
            className="spine items-baseline gap-y-4 border-t border-line py-10"
          >
            <div>{typeof r.score === "number" && <Meter value={r.score} label="match" delay={i * 2} />}</div>
            <Excerpt text={readableDates(r.text)} query={query} />
            <div className="text-sm md:col-start-2 xl:col-start-3">
              <Sources
                claim={{
                  id: null,
                  statement: "",
                  status: "SUPPORTED",
                  confidence: null,
                  source_url: r.source_url,
                  source_filename: r.source_filename,
                  source_filenames: r.source_filename ? [r.source_filename] : [],
                  source_span: null,
                }}
              />
              <p className="mt-0.5 text-xs text-ink-muted">
                {r.source_filename ? "Your record" : "Reference"}
                {r.page_number !== null && `, page ${r.page_number}`}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {results.length === asked && asked < MOST && (
        <div className="indent mt-6">
          <Button look="outline" busy={busy} onClick={onMore}>
            Show more
          </Button>
        </div>
      )}
    </div>
  );
}

/** A step wedge, the strip a printer uses to judge an exposure: the stronger the match, the deeper it prints. */
function Wedge({ value, delay }: { value: number; delay: number }) {
  return (
    <span className="grow flex h-3 w-28" aria-hidden="true" style={{ "--i": delay } as React.CSSProperties}>
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className={i < Math.round(value * 10) ? "flex-1" : "flex-1 border-y border-line last:border-r"}
          style={i < Math.round(value * 10) ? { background: `var(--wedge-${i})` } : undefined}
        />
      ))}
    </span>
  );
}

/** How strongly the models rate it: in a word, and as a wedge. */
function Meter({ value, label, delay = 0 }: { value: number; label: string; delay?: number }) {
  return (
    <p className="flex items-center gap-2.5 text-sm text-ink-muted md:flex-col md:items-start md:gap-2.5">
      {strength(value)} {label}
      <Wedge value={value} delay={delay} />
    </p>
  );
}

function Verdict({ claim }: { claim: Claim }) {
  const backed = claim.status === "SUPPORTED" || claim.status === "DERIVED";
  return (
    <div className="spine gap-y-5" aria-live="polite">
      <div className="max-md:order-last md:pt-2">
        {/* The score measures support, so it says nothing about a statement that was contradicted or found nowhere. */}
        {backed && claim.confidence !== null && <Meter value={claim.confidence} label="support" />}
      </div>
      <div>
        <h2 className="appear font-display text-3xl font-medium">{verdict(claim)}</h2>
        <p className="mt-4 text-lg">
          {/* Only a backed statement takes the stain. */}
          <span className={backed ? "stain stain-in" : undefined} style={{ "--after": "200ms" } as React.CSSProperties}>
            {readableDates(claim.statement)}
          </span>
        </p>
      </div>
      <div className="text-sm md:col-start-2 xl:col-start-3 xl:pt-3">
        <Sources claim={claim} />
      </div>
    </div>
  );
}
