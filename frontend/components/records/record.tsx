"use client";

import { ChevronDown, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { DocumentRead, ObservationRead, ProgressEvent } from "@/lib/api";
import { formatDay, formatStamp } from "@/lib/dates";
import { capital, contentsOf, summarise, describeRange, splitReading, standingOf } from "@/lib/readings";
import { DOCUMENT_STAGES, toSteps } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { WorkingMark } from "@/components/brand";
import { Corrected, Outside, Tick } from "@/components/ui";
import { Contact } from "./contact";
import { DateForm } from "./date-form";

const ORDER = ["queued", "extract", "index", "graph"];

/** Where a record is in being read: one bar per stage, the current one sweeping. */
function Reading({ events }: { events: ProgressEvent[] }) {
  const steps = toSteps(events, DOCUMENT_STAGES);
  const done = events.some((e) => e.stage === "processed");
  const reached = done ? ORDER.length : Math.max(0, ...events.map((e) => ORDER.indexOf(e.stage)));
  return (
    <div className="max-w-sm">
      <p className="flex items-center gap-2 text-sm">
        <WorkingMark className="size-4 shrink-0" />
        <span key={steps.at(-1)?.label} className="roll-up" aria-live="polite">
          {steps.at(-1)?.label ?? "Waiting to start"}
        </span>
      </p>
      <div className="mt-2 grid grid-cols-4 gap-1" aria-hidden="true">
        {ORDER.map((stage, i) => (
          <span key={stage} className="relative h-1 overflow-hidden bg-line text-stain-line">
            <span
              className="absolute inset-0 origin-left bg-stain-line transition-[scale] duration-(--travel) ease-(--ease-settle)"
              style={{ scale: i < reached ? "1 1" : "0 1" }}
            />
            {i === reached && <span className="running absolute inset-0" />}
          </span>
        ))}
      </div>
    </div>
  );
}

function Contents({ facts }: { facts: ObservationRead[] }) {
  return (
    <table className="w-full text-sm tabular-nums">
      <thead className="sr-only">
        <tr>
          <th>Name</th>
          <th>Result</th>
          <th>Range printed on the record</th>
        </tr>
      </thead>
      <tbody>
        {contentsOf(facts).map((fact) => {
          const { main, unit } = splitReading(fact);
          const place = standingOf(fact);
          const range = describeRange(fact.reference_range);
          return (
            <tr key={fact.id} className="border-t border-line first:border-0">
              <td className="w-2/5 py-3 pr-4 align-baseline lg:w-[38%]">{fact.name}</td>
              <td className="py-3 pr-4 align-baseline">
                <div className="flex flex-wrap gap-x-3">
                  <span>
                    {capital(main)} {unit}
                  </span>
                  {place && place.side !== "in" && <Outside place={place} />}
                </div>
                <Corrected from={fact.corrected_from} />
                {range && <span className="block text-xs text-ink-muted md:hidden">{range}</span>}
              </td>
              <td className="w-1/4 py-3 align-baseline text-ink-muted max-md:hidden lg:w-[18.75rem]">{range}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function Record({
  doc,
  facts,
  events,
  linked,
  landed,
  entering,
  leaving,
  onDelete,
  onRetry,
  onDated,
  onOriginal,
}: {
  doc: DocumentRead;
  facts: ObservationRead[];
  events: ProgressEvent[];
  /** The page was opened from a citation of this record. */
  linked: boolean;
  /** It has just finished being read, or been given its date. */
  landed: boolean;
  entering: boolean;
  leaving: boolean;
  onDelete: () => void;
  onRetry: () => void;
  onDated: (doc: DocumentRead) => void;
  onOriginal: () => void;
}) {
  const [open, setOpen] = useState(linked);
  const row = useRef<HTMLLIElement>(null);
  const detailId = useId();
  const reading = doc.status === "uploaded" || doc.status === "processing";
  const contents = summarise(facts);
  const expandable = doc.status === "processed" && facts.length > 0;

  useEffect(() => {
    if (linked) row.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [linked]);

  return (
    <li ref={row} className={cn("unfold -mx-4", entering && "unfold-in")} data-open={!leaving}>
      <div className={cn("px-4", (landed || linked) && "landed")}>
        <div className="lane group/record border-t border-line" data-open={open}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-7 md:grid-cols-[11.5rem_minmax(0,1fr)_auto] md:gap-x-8 lg:grid-cols-[13.5rem_minmax(0,1fr)_17rem_auto]">
            <p className={cn("text-sm tabular-nums", doc.needs_date || !doc.document_date ? "text-ink-muted" : "")}>
              {doc.needs_date ? (
                "No date"
              ) : doc.document_date ? (
                <span key={doc.document_date} className={landed ? "roll-up inline-block" : ""}>
                  {formatDay(doc.document_date)}
                </span>
              ) : reading ? (
                "New"
              ) : (
                "Not read"
              )}
            </p>

            <div className="min-w-0 max-md:col-span-2 max-md:row-start-2">
              <h2 className="leading-snug wrap-anywhere">
                {expandable ? (
                  <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                    aria-controls={detailId}
                    className="text-left before:absolute before:inset-0 before:content-['']"
                  >
                    {doc.filename}
                    <ChevronDown
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className={cn(
                        "ml-2 inline size-4 text-ink-muted transition-[rotate] duration-(--settle) ease-(--ease-settle)",
                        open && "rotate-180",
                      )}
                    />
                  </button>
                ) : (
                  doc.filename
                )}
              </h2>
              {doc.status === "processed" && (
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-muted">
                  {landed && <Tick className="shrink-0 text-stain" />}
                  {contents || "Nothing to put on the timeline"}
                  {!expandable && (
                    <button type="button" onClick={onOriginal} className="textlink relative ml-2">
                      See the original
                    </button>
                  )}
                </p>
              )}
              {/* Stays mounted once shown, so it folds away when the record is done. */}
              {(reading || events.length > 0) && (
                <div className="unfold" data-open={reading}>
                  <div>
                    <div className="pt-1.5">
                      <Reading events={events} />
                    </div>
                  </div>
                </div>
              )}
              {doc.status === "failed" && (
                <p className="mt-1.5 text-sm text-mark wrap-anywhere">
                  {doc.error_message ?? "This record couldn't be read."}{" "}
                  <button type="button" onClick={onRetry} className="textlink font-medium">
                    Try again
                  </button>
                </p>
              )}
              {doc.status === "processed" && doc.needs_date && (
                <div className="relative pt-5">
                  <DateForm doc={doc} onSaved={onDated} />
                </div>
              )}
            </div>

            <div className="max-lg:mt-4 max-md:col-span-2 max-md:row-start-3 md:max-lg:col-start-2 md:max-lg:row-start-2 lg:self-center">
              {doc.status === "processed" && <Contact facts={facts} />}
            </div>

            <div className="relative -my-2 -mr-3 size-10 self-start max-md:col-start-2 max-md:row-start-1 md:max-lg:col-start-3 md:max-lg:row-start-1">
              {!reading && (
                <button
                  type="button"
                  onClick={onDelete}
                  aria-label={`Delete ${doc.filename}`}
                  className="press group/bin grid size-10 place-items-center rounded text-ink-muted hover:bg-surface hover:text-mark md:pointer-fine:opacity-0 md:pointer-fine:focus-visible:opacity-100 md:pointer-fine:group-hover/record:opacity-100"
                >
                  <Trash2
                    strokeWidth={1.75}
                    className="size-[1.125rem] overflow-visible [&>path:nth-child(n+3)]:origin-[80%_25%] [&>path:nth-child(n+3)]:transition-[rotate] [&>path:nth-child(n+3)]:duration-(--settle) group-hover/bin:[&>path:nth-child(n+3)]:rotate-12"
                  />
                </button>
              )}
            </div>
          </div>

          {expandable && (
            <div id={detailId} className="unfold" data-open={open}>
              <div>
                <div className="pb-14 pt-1 indent">
                  <div className="slip relative px-5 py-4 md:-ml-8 md:px-8 md:py-6">
                    <Contents facts={facts} />
                    <p className="mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
                      <button type="button" onClick={onOriginal} className="textlink text-sm font-medium">
                        See the original
                      </button>
                      <span className="text-xs text-ink-muted">Added {formatStamp(doc.uploaded_at)}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
