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
import { Outside } from "@/components/ui";
import { Plot } from "./plot";

/** The printed figure. When the crosshair moves to another date it rolls in the direction the value went. */
function Figure({ reading, unit, small }: { reading: Reading; unit: string; small: boolean }) {
  const [shown, setShown] = useState(reading);
  const [roll, setRoll] = useState("");
  if (reading.id !== shown.id) {
    setRoll((reading.num ?? 0) >= (shown.num ?? 0) ? "roll-up" : "roll-down");
    setShown(reading);
  }
  return (
    <span
      key={reading.id}
      className={cn(
        "inline-block tabular-nums",
        roll,
        small ? "text-sm" : "font-display text-2xl font-medium lg:text-[2.125rem]",
      )}
    >
      {capital(reading.value)}
      {unit && <span className="ml-1.5 font-sans text-sm font-normal text-ink-muted">{unit}</span>}
    </span>
  );
}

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
  const change = at ? null : changeSince({ ...row, readings: visible });
  const isText = row.kind !== "number";
  const place = reading && row.kind !== "span" ? standing(reading, row.printed) : null;
  // A medicine's or condition's status: "Continued", "Resolved".
  const status = reading && row.kind === "span" && reading.flag !== reading.value ? notableFlag(reading.flag) : null;
  const others = reading ? alsoReported(row, reading) : [];

  return (
    <li ref={item} className="unfold -mx-4" data-open={!hidden}>
      <div className="px-4">
        <div className="lane group/row border-t border-line" data-open={open}>
          <div className="track items-stretch max-md:pt-3">
            <h3 className="[grid-area:name] flex">
              <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-controls={detailId}
                className="flex w-full gap-x-2 py-1 text-left max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:content-start md:items-start md:justify-between md:py-3.5"
              >
                <span className="max-md:contents">
                  <span className="block leading-snug">{row.name}</span>
                  {row.rangeText && (
                    <span className="mt-0.5 line-clamp-2 text-xs text-ink-muted max-md:order-last max-md:col-span-2">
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
                "print relative transition-[height] duration-(--travel) ease-(--ease-settle) [grid-area:plot]",
                row.kind === "number" ? (open ? "h-48" : "h-[5.5rem]") : "h-14",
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
                "pb-1 text-right [grid-area:value] md:mt-0 md:pb-3 md:text-left",
                // Sits the figure on the same line as the name beside it.
                isText ? "pt-1 md:pt-3" : "-mt-[0.4375rem] md:pt-[0.1875rem] lg:-mt-0.5",
                intro && "appear",
              )}
              style={intro ? ({ "--after": "400ms" } as React.CSSProperties) : undefined}
            >
              {reading ? (
                <>
                  <Figure reading={reading} unit={isText ? "" : row.unit} small={isText} />
                  <div className="text-xs text-ink-muted md:mt-px">
                    {place && (
                      <p>{place.side === "in" ? place.words : <Outside place={place} className="text-ink" />}</p>
                    )}
                    {status && <p>{capital(status)}</p>}
                    {change && (
                      <p className="whitespace-nowrap">
                        {change.change} since {formatMonth(change.since)}
                      </p>
                    )}
                    {others.length > 0 && (
                      <p>
                        {others.length === 1 ? "Another record says" : "Other records say"} {others.join(", ")}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <span className="font-display text-2xl text-line-strong" aria-label="No reading on this date">
                  –
                </span>
              )}
            </div>
          </div>

          <div id={detailId} className="unfold" data-open={open}>
            <div>
              <div className="track pb-10 pt-4">
                <div className="slip px-4 pb-5 pt-2 max-md:col-span-2 md:col-start-2 md:col-end-4 md:-ml-1 md:px-5">
                  {what && <p className="border-b border-line pb-2.5 pt-1.5 text-sm">{what}</p>}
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
                          <td className="w-32 py-2 pr-4 align-baseline text-ink-muted">
                            {r.date ? formatDay(r.date) : "No date"}
                            {r.provisional && <span className="block text-xs text-mark">Date not confirmed</span>}
                          </td>
                          <td className="py-2 pr-4 align-baseline">
                            <div className="flex flex-wrap gap-x-3">
                              <span>
                                {capital(r.value)} {row.kind !== "span" && row.unit}
                              </span>
                              <Beside row={row} reading={r} />
                            </div>
                            {r.documentId && (
                              <Link
                                href={`/documents#${r.documentId}`}
                                className="textlink block w-fit text-xs wrap-anywhere text-stain md:hidden"
                              >
                                {filenames.get(r.documentId) ?? "Record"}
                              </Link>
                            )}
                          </td>
                          <td className="py-2 pr-4 align-baseline text-ink-muted max-md:hidden">
                            {describeRange(r.rangeText)}
                          </td>
                          <td className="w-2/5 max-w-0 truncate py-2 text-right align-baseline max-md:hidden">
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
                    className="group/ask mt-4 inline-flex items-center gap-1 text-sm font-medium"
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
