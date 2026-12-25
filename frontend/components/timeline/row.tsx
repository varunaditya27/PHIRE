import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { formatDay, formatMonth, toDay } from "@/lib/dates";
import { whatIs } from "@/lib/glossary";
import {
  alsoReported,
  capital,
  changeSince,
  describeRange,
  notableFlag,
  questionFor,
  standing,
  type Reading,
  type Row,
} from "@/lib/readings";
import { cn } from "@/lib/utils";
import { Figure } from "@/components/figure";
import { Corrected, Outside } from "@/components/ui";
import { Plot } from "./plot";

function describe(row: Row) {
  const list = row.readings.map((r) => `${r.value} ${row.unit} on ${r.date ? formatDay(r.date) : "an unknown date"}`);
  const place = row.kind === "span" ? null : standing(row.readings[row.readings.length - 1], row.printed);
  return `${row.name}: ${list.join(", ")}${place ? `. Latest: ${place.words}` : ""}`;
}

/** What to add to a value in the table: how it stands if outside its range, or a medicine's status. */
function Beside({ row, reading }: { row: Row; reading: Reading }) {
  if (row.kind === "span") {
    const status = reading.flag !== reading.value ? notableFlag(reading.flag) : null;
    return status && <span className="text-ink-muted">{capital(status)}</span>;
  }
  const place = standing(reading);
  return place && place.side !== "in" && <Outside place={place} />;
}

/** A value, and in words how it stands. */
function Shown({ row, reading }: { row: Row; reading: Reading | undefined }) {
  const isText = row.kind !== "number";
  if (!reading)
    return (
      <span
        role="img"
        aria-label="No reading on this date"
        className={cn("block text-line-strong", isText ? "text-sm" : "font-display text-2xl lg:text-[2.125rem]")}
      >
        –
      </span>
    );
  const place = row.kind === "span" ? null : standing(reading, row.printed);
  // A medicine's or condition's status: "Continued", "Resolved".
  const status = row.kind === "span" && reading.flag !== reading.value ? notableFlag(reading.flag) : null;
  const others = alsoReported(row, reading);
  return (
    <div>
      {isText ? (
        <span className="block text-sm">{capital(reading.value)}</span>
      ) : (
        <Figure reading={reading} unit={row.unit} />
      )}
      <div className="mt-0.5 text-sm text-ink-muted">
        {place && <p>{place.side === "in" ? place.words : <Outside place={place} className="text-ink" />}</p>}
        {status && <p>{capital(status)}</p>}
        {others.length > 0 && (
          <p>
            {others.length === 1 ? "Another record says" : "Other records say"} {others.join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}

export function TimelineRow({
  row,
  visible,
  x,
  at,
  intro,
  years,
  filenames,
  hidden,
  called,
}: {
  row: Row;
  /** The readings inside the chosen stretch of time, for the "since" comparison. */
  visible: Reading[];
  x: (day: number) => number;
  at: string | null;
  intro: boolean;
  /** Days on which a year starts. */
  years: number[];
  filenames: Map<string, string>;
  /** Folded away by the filter. */
  hidden: boolean;
  /** Goes up each time the overview sends the person here. */
  called: number;
}) {
  const [open, setOpen] = useState(false);
  const item = useRef<HTMLLIElement>(null);
  // Named in the overview and pressed: go to it and open it.
  const [seen, setSeen] = useState(0);
  if (called !== seen) {
    setSeen(called);
    if (called) setOpen(true);
  }
  useEffect(() => {
    if (called) item.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [called]);
  const what = whatIs(row.name);
  const detailId = useId();
  const latest = row.readings[row.readings.length - 1];
  const reading = at ? row.readings.findLast((r) => r.date === at) : latest;
  const change = changeSince({ ...row, readings: visible });
  const isText = row.kind !== "number";

  return (
    <li ref={item} className="unfold -mx-4" data-open={!hidden}>
      <div className="px-4">
        <div className="lane group/row border-t border-line" data-open={open}>
          <div className="track items-stretch max-md:pb-2 max-md:pt-[1.5625rem]">
            <h3 className="[grid-area:name] flex">
              <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-controls={detailId}
                className="flex w-full gap-x-2 py-1 text-left max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:content-start md:items-start md:justify-between md:py-6"
              >
                <span className="max-md:contents">
                  <span className="block leading-snug">{row.name}</span>
                  {/* A range that is drawn has its numbers on the chart. One that can't be is given here as printed. */}
                  {row.rangeText && !row.range && !row.pressure && (
                    <span className="mt-1 line-clamp-2 text-xs text-ink-muted max-md:order-last max-md:col-span-2">
                      {row.rangeText}
                    </span>
                  )}
                </span>
                <ChevronDown
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className={cn(
                    "mt-1 size-4 shrink-0 text-ink-muted transition-[rotate,opacity,translate] duration-(--settle) ease-(--ease-settle)",
                    open
                      ? "rotate-180"
                      : "md:pointer-fine:opacity-35 md:pointer-fine:group-hover/row:opacity-100 md:pointer-fine:group-focus-within/row:opacity-100",
                  )}
                />
              </button>
            </h3>

            <div
              role="img"
              aria-label={describe(row)}
              className={cn(
                "print relative touch-pan-y transition-[height] duration-(--travel) ease-(--ease-settle) [grid-area:plot]",
                row.kind === "number" ? (open ? "h-60" : "h-32 max-md:h-28") : "h-[4.5rem] max-md:h-12",
              )}
            >
              <div className="absolute inset-0 overflow-hidden">
                <div className={cn("absolute inset-y-0 left-10 right-0", intro && "sweep-in")}>
                  {/* On a phone, and in an open row, the year marks and crosshair stay inside the plot. */}
                  <span aria-hidden="true" className={open ? undefined : "md:hidden"}>
                    {years.map((day) => (
                      <span key={day} className="absolute inset-y-0 w-px bg-line" style={{ left: `${x(day)}%` }} />
                    ))}
                  </span>
                  <Plot row={row} x={x} at={at} open={open} />
                  {at && (
                    <span
                      className={cn("absolute inset-y-0 z-10 w-px bg-ink/50", !open && "md:hidden")}
                      style={{ left: `${x(toDay(at))}%` }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div
              className={cn(
                "pb-1 text-right [grid-area:value] md:mt-0 md:pb-6 md:text-left",
                // Sits the figure on the same line as the name beside it.
                isText ? "pt-1 md:pt-[1.5625rem]" : "-mt-[0.4375rem] md:pt-[0.8125rem] lg:pt-[0.6875rem]",
                intro && "appear",
              )}
              style={intro ? ({ "--after": "400ms" } as React.CSSProperties) : undefined}
            >
              <div className="grid *:col-start-1 *:row-start-1">
                <Shown row={row} reading={reading} />
                {/* The latest keeps its place while another date is shown, so nothing moves under the crosshair. */}
                {at && (
                  <div aria-hidden="true" className="invisible">
                    <Shown row={row} reading={latest} />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div id={detailId} className="unfold" data-open={open}>
            <div>
              <div className="track pb-14 pt-6">
                <div className="slip px-5 pb-7 pt-5 max-md:col-span-2 md:col-start-2 md:col-end-4 md:-ml-1 md:px-8 md:pb-8 md:pt-7">
                  {(what || change) && (
                    <p className="mb-4 max-w-prose text-pretty">
                      {what}
                      {change && (
                        <span className="block text-ink-muted not-first:mt-1">
                          {change.change} since {formatMonth(change.since)}.
                        </span>
                      )}
                    </p>
                  )}
                  <table className="w-full text-sm tabular-nums">
                    <thead className="sr-only">
                      <tr>
                        <th>Date</th>
                        <th>Result</th>
                        <th>Range printed on the record</th>
                        <th>Record</th>
                      </tr>
                    </thead>
                    <tbody>
                      {row.readings.toReversed().map((r) => (
                        <tr key={r.id} className="border-t border-line first:border-0">
                          <td className="w-32 py-3 pr-4 align-baseline text-ink-muted">
                            {r.date ? formatDay(r.date) : "No date"}
                            {r.provisional && <span className="block text-xs text-mark">Date not confirmed</span>}
                          </td>
                          <td className="py-3 pr-4 align-baseline">
                            <div className="flex flex-wrap gap-x-3">
                              <span>
                                {capital(r.value)} {row.kind !== "span" && row.unit}
                              </span>
                              <Beside row={row} reading={r} />
                            </div>
                            <Corrected from={r.correctedFrom} />
                            {r.documentId && (
                              <Link
                                href={`/documents#${r.documentId}`}
                                className="textlink block w-fit text-xs wrap-anywhere text-stain md:hidden"
                              >
                                {filenames.get(r.documentId) ?? "Record"}
                              </Link>
                            )}
                          </td>
                          <td className="py-3 pr-4 align-baseline text-ink-muted max-md:hidden">
                            {describeRange(r.rangeText)}
                          </td>
                          <td className="w-2/5 max-w-0 truncate py-3 text-right align-baseline max-md:hidden">
                            {r.documentId && (
                              <Link href={`/documents#${r.documentId}`} className="textlink text-stain">
                                {filenames.get(r.documentId) ?? "Record"}
                              </Link>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Link
                    href={`/chat?q=${encodeURIComponent(questionFor(row))}`}
                    className="group/ask mt-6 inline-flex items-center gap-1 text-sm font-medium"
                  >
                    <span className="textlink">{questionFor(row)}</span>
                    <ArrowUpRight
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="size-4 transition-[translate] duration-(--settle) group-hover/ask:-translate-y-0.5 group-hover/ask:translate-x-0.5"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
