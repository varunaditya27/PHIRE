"use client";

import { useState } from "react";
import { api, type Claim, type EvidenceCitation } from "@/lib/api";
import { readableDates } from "@/lib/dates";
import { percent, verdict } from "@/lib/claims";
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
    placeholder: "LDL cholesterol",
    action: "Search",
    about: "Searches your records and the medical references stored on this computer.",
  },
  check: {
    label: "Statement to check",
    placeholder: "My last HbA1c was under 6%",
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
      <Band title="Evidence" className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(mode, text[mode].trim());
          }}
          className="order-last flex w-full items-center gap-3 border-b border-band-muted pb-2 md:mt-2 transition-colors focus-within:border-band-stain"
        >
          <input
            key={mode}
            type={mode === "search" ? "search" : "text"}
            aria-label={field.label}
            value={text[mode]}
            onChange={(e) => setText({ ...text, [mode]: e.target.value })}
            placeholder={field.placeholder}
            className="appear min-w-0 flex-1 bg-transparent font-display text-2xl font-medium outline-none placeholder:text-band-muted/70 [&::-webkit-search-cancel-button]:hidden"
          />
          <Button look="band" type="submit" busy={busy === mode} disabled={!text[mode].trim()} className="h-10 px-4">
            {field.action}
          </Button>
        </form>
        <Choice
          label="What to do"
          options={MODES}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError(null);
          }}
        />
      </Band>

      <Body className="pt-8">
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
            <p className="text-ink-muted">{field.about}</p>
          ))}
        {!error &&
          mode === "check" &&
          (checked ? (
            <Verdict key={checked.statement} claim={checked} />
          ) : (
            <p className="text-ink-muted">{field.about}</p>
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
  if (!results.length) return <p>Nothing matches “{query}”.</p>;
  return (
    <div className={`transition-opacity duration-(--settle) ${busy ? "opacity-50" : ""}`}>
      <ol className="border-b border-line">
        {results.map((r, i) => (
          <li
            key={`${query}-${r.evidence_passage_id}`}
            className="grid gap-x-12 gap-y-3 border-t border-line py-6 md:grid-cols-[minmax(0,1fr)_15rem]"
          >
            <Excerpt text={readableDates(r.text)} query={query} />
            <div className="text-sm md:row-start-1 md:col-start-2">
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
              <p className="text-xs text-ink-muted">
                {r.source_filename ? "Your record" : "Reference"}
                {r.page_number !== null && `, page ${r.page_number}`}
              </p>
              {typeof r.score === "number" && (
                <p className="mt-2 flex items-center gap-2.5 text-xs tabular-nums text-ink-muted">
                  <span className="h-1 w-20 bg-line" aria-hidden="true">
                    <span
                      className="grow block h-full bg-ink"
                      style={{ width: percent(r.score), "--i": i * 2 } as React.CSSProperties}
                    />
                  </span>
                  {percent(r.score)} match
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {results.length === asked && asked < MOST && (
        <Button look="outline" busy={busy} onClick={onMore} className="mt-6">
          Show more
        </Button>
      )}
    </div>
  );
}

function Verdict({ claim }: { claim: Claim }) {
  const backed = claim.status === "SUPPORTED" || claim.status === "DERIVED";
  return (
    <div className="max-w-3xl" aria-live="polite">
      <h2 className="appear font-display text-3xl font-medium">{verdict(claim)}</h2>
      <p className="mt-5 text-lg">
        {/* Only a backed statement takes the stain. */}
        <span className={backed ? "stain stain-in" : undefined} style={{ "--after": "200ms" } as React.CSSProperties}>
          {readableDates(claim.statement)}
        </span>
      </p>
      <div className="mt-5 text-sm">
        <Sources claim={claim} />
        {claim.confidence !== null && claim.confidence > 0 && (
          <p className="mt-2 flex items-center gap-2.5 text-xs tabular-nums text-ink-muted">
            <span className="h-1 w-20 bg-line" aria-hidden="true">
              <span className="grow block h-full bg-ink" style={{ width: percent(claim.confidence) }} />
            </span>
            {percent(claim.confidence)} confidence
          </p>
        )}
      </div>
    </div>
  );
}
