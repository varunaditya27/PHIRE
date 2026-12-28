"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { api, type DocumentRead, type ObservationRead } from "@/lib/api";
import { formatDay, ticksBetween, toDay } from "@/lib/dates";
import { onGoTo } from "@/lib/goto";
import { buildPanels, overview, type Row } from "@/lib/readings";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";
import { Band, Body, Footer } from "@/components/shell";
import { buttonClass, Choice, Problem } from "@/components/ui";
import { TimelineRow } from "./row";
import { useSpan } from "./use-span";

const load = () => Promise.all([api.observations.list(), api.documents.list()]);

export function Timeline() {
  const { data, error, retry } = useLoad(load, { keep: true });

  if (data?.[0].length) return <Chart observations={data[0]} documents={data[1]} />;
  return (
    <>
      <Band title="Timeline">{!data && !error && <div className="h-11" />}</Band>
      {/* Holds the axis's place, so nothing moves when it arrives. */}
      {!data && !error && (
        <div className="print emulsion">
          <div className="gutter">
            <div className="h-[5.25rem] border-y border-line-strong md:h-[4.125rem]" />
          </div>
        </div>
      )}
      <Body className={error ? "pt-8" : undefined}>
        {error ? (
          <Problem message={error} action="Try again" onAction={retry} />
        ) : data ? (
          <Empty waiting={data[1].some((d) => d.status === "uploaded" || d.status === "processing")} />
        ) : (
          <Skeleton />
        )}
        <Footer />
      </Body>
    </>
  );
}

/** A range with no readings in it. Reaching for the button sketches the line that would go there. */
function Empty({ waiting }: { waiting: boolean }) {
  const points = [
    [4, 22],
    [28, 34],
    [47, 58],
    [74, 63],
    [96, 74],
  ];
  return (
    <div className="indent group/empty pb-6">
      <div aria-hidden="true" className="print relative h-56 md:h-80">
        <div className="brushed absolute -inset-x-5 inset-y-0">
          <div className="strip absolute inset-0" />
        </div>
        <div className="absolute inset-x-0 bottom-[22%] top-1/2 border-t border-stain-edge bg-linear-to-b from-stain-soft" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="sketch absolute inset-0 h-[88%] w-full">
          <polyline
            points={points.map((p) => p.join(",")).join(" ")}
            fill="none"
            vectorEffect="non-scaling-stroke"
            className="stroke-ink [stroke-width:1.5]"
          />
        </svg>
        {points.map(([left, top], i) => (
          <span
            key={left}
            className={cn(
              "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-ink bg-ground",
              i > 0 && "sketch-dot",
            )}
            style={{ left: `${left}%`, top: `${top * 0.88}%`, "--i": i } as React.CSSProperties}
          />
        ))}
      </div>
      <h2 className="mt-8 font-display text-2xl font-medium">
        {waiting ? "Your record is being read" : "Nothing here yet"}
      </h2>
      <p className="mt-2 max-w-md text-ink-muted">
        {waiting
          ? "Its results will appear here when it's done."
          : "Add a lab report, prescription or discharge summary."}
      </p>
      <Link href="/documents" className={buttonClass("solid", "mt-6")}>
        {waiting ? "See progress" : "Add a record"}
      </Link>
    </div>
  );
}

function Skeleton() {
  return (
    <div role="status" aria-label="Loading your timeline" className="late">
      <div className="relative pt-12">
        <div className="track absolute inset-0 max-md:hidden">
          <div className="print brushed relative -mx-5 h-full [grid-area:plot]">
            <div className="strip absolute inset-0" />
          </div>
        </div>
        {[70, 52, 60, 44, 66].map((width, i) => (
          <div key={i} className="track relative h-32 items-center border-t border-line">
            <span className="h-3 rounded-sm bg-line [grid-area:name]" style={{ width: `${width}%` }} />
            <span className="print h-px [grid-area:plot] max-md:h-14">
              <span className="breathe block h-px bg-line-strong" />
            </span>
            <span className="h-6 w-16 rounded-sm bg-line [grid-area:value]" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The whole page in one sentence, before any chart. Each name goes to its row. */
function Overview({ total, outside, onCall }: { total: number; outside: Row[]; onCall: (key: string) => void }) {
  const name = (row: Row) => (
    <button key={row.key} type="button" onClick={() => onCall(row.key)} className="textlink">
      {row.name}
    </button>
  );
  const inside = total - outside.length;
  return (
    <p className="mb-7 max-w-3xl text-balance font-display text-xl font-medium md:mb-8 md:text-2xl md:mt-5 md:text-center">
      {outside.length === 0
        ? total === 1
          ? "Your latest result is in range."
          : `All ${total} of your latest results are in range.`
        : `${inside || "None"} of your ${total} latest results ${inside === 1 ? "is" : "are"} in range. `}
      {outside.length === 1 && <>{name(outside[0])} is outside.</>}
      {outside.length === 2 && (
        <>
          {name(outside[0])} and {name(outside[1])} are outside.
        </>
      )}
      {outside.length > 2 && `${outside.length} are outside.`}
    </p>
  );
}

/** What the marks on the chart are. Said once, at its head. */
function Key({ provisional, className }: { provisional: boolean; className?: string }) {
  return (
    <p className={cn("flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-ink-muted", className)}>
      <span className="flex items-center gap-1.5">
        <span className="print h-3 w-6 border-y border-stain-edge bg-stain-soft" />
        Range printed by the lab
      </span>
      {provisional && (
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-[1.5px] border-ink" />
          Date not confirmed
        </span>
      )}
    </p>
  );
}

type Scope = "1" | "3" | "all";
const YEAR = 365.25;
let introduced = false;

function Chart({ observations, documents }: { observations: ObservationRead[]; documents: DocumentRead[] }) {
  const panels = useMemo(() => buildPanels(observations, documents), [observations, documents]);
  const [scope, setScope] = useState<Scope>("all");
  const [at, setAt] = useState<string | null>(null);
  const [onlyOutside, setOnlyOutside] = useState(false);
  const { total, outside: beyond } = useMemo(() => overview(panels), [panels]);
  const outside = useMemo(() => new Set(beyond.map((r) => r.key)), [beyond]);
  const [called, setCalled] = useState<{ key: string; times: number }>({ key: "", times: 0 });
  const hides = (key: string) => onlyOutside && !outside.has(key);
  const axis = useRef<HTMLDivElement>(null);
  /** Where a finger came down on a plot, and whether it has since been drawn along it. */
  const finger = useRef<{ x: number; drawn: boolean } | null>(null);

  const call = (key: string) => setCalled(({ times }) => ({ key, times: times + 1 }));
  useEffect(
    () =>
      onGoTo("result", (key) => {
        setOnlyOutside(false);
        call(key);
      }),
    [],
  );

  // The opening sweep plays once per visit, not every time this page is reopened.
  const [intro] = useState(() => !introduced);
  useEffect(() => {
    introduced = true;
  }, []);

  const dates = useMemo(
    () => [...new Set(observations.map((o) => o.observed_date).filter((d): d is string => d !== null))].sort(),
    [observations],
  );
  const first = toDay(dates[0] ?? new Date().toISOString());
  const last = toDay(dates[dates.length - 1] ?? new Date().toISOString());
  const from = scope === "all" ? first : Math.max(first, last - Number(scope) * YEAR);
  const margin = Math.max((last - from) * 0.03, 6);
  const [spanFrom, spanTo] = useSpan(from - margin, last + margin);
  const x = (day: number) => ((day - spanFrom) / (spanTo - spanFrom)) * 100;

  const inScope = (date: string) => toDay(date) >= from - 1;
  const scopes = [
    { value: "1" as const, label: "1 year", fits: last - first > YEAR },
    { value: "3" as const, label: "3 years", fits: last - first > 3 * YEAR },
    { value: "all" as const, label: "All", fits: true },
  ].filter((s) => s.fits);

  const filenames = useMemo(() => new Map(documents.map((d) => [d.id, d.filename])), [documents]);
  const marks = useMemo(() => {
    const byDate = new Map<string, DocumentRead[]>();
    for (const d of documents) {
      if (d.document_date && d.status === "processed")
        byDate.set(d.document_date, [...(byDate.get(d.document_date) ?? []), d]);
    }
    return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [documents]);
  const provisional = panels.some((p) => p.rows.some((r) => r.readings.some((o) => o.provisional)));
  const undated = documents.filter((d) => d.needs_date).length;
  const recordAt = at ? marks.find(([date]) => date === at)?.[1] : null;

  /** The crosshair settles on the nearest date that has a reading. */
  const follow = (clientX: number, toggle = false) => {
    const box = axis.current?.getBoundingClientRect();
    const candidates = dates.filter(inScope);
    if (!box || !candidates.length) return;
    const share = (clientX - box.left) / box.width;
    if (share < -0.01 || share > 1.01) return setAt(null);
    const day = spanFrom + share * (spanTo - spanFrom);
    const near = candidates.reduce((a, b) => (Math.abs(toDay(b) - day) < Math.abs(toDay(a) - day) ? b : a));
    setAt(toggle && near === at ? null : near);
  };

  const ticks =
    first === last
      ? [{ day: first, label: formatDay(dates[0] ?? new Date().toISOString()), year: false, minor: false }]
      : ticksBetween(spanFrom, Math.min(spanTo, last)).filter((t) => x(t.day) > 2);
  const years = ticks.filter((t) => t.year).map((t) => t.day);

  return (
    <>
      <Band title="Timeline">
        {total > 0 && <Overview total={total} outside={beyond} onCall={call} />}
        <div className="flex flex-wrap items-center min-h-11 gap-x-3 gap-y-3 md:justify-center">
          {scopes.length > 1 && <Choice label="Show" options={scopes} value={scope} onChange={setScope} />}
          {/* One or two are named in the sentence, and go to their rows. */}
          {(outside.size > 2 || onlyOutside) && (
            <button
              type="button"
              aria-pressed={onlyOutside}
              onClick={() => setOnlyOutside(!onlyOutside)}
              className="press h-11 rounded border border-line-strong bg-ground/55 px-4 text-sm text-ink-muted max-md:px-3 hover:text-ink aria-pressed:bg-ink aria-pressed:text-ground"
            >
              Only outside range
            </button>
          )}
          <Link href="/summary" className="textlink text-sm md:ml-3">
            Summary for your doctor
          </Link>
          {undated > 0 && (
            <Link href="/documents" className="textlink text-sm text-mark md:ml-3">
              {undated === 1 ? "1 record needs a date" : `${undated} records need a date`}
            </Link>
          )}
        </div>
      </Band>

      {/* The axis stays in view: every row below is read against it. */}
      <ViewTransition enter="axis" exit="page" default="none">
        <div data-axis className="print emulsion sticky top-0 z-20 md:top-16">
          <div className="gutter">
            <div className="track items-start border-y border-line-strong pt-3 text-xs">
              <p className="truncate [grid-area:name]">
                {recordAt ? (
                  <span key={at} className="appear text-mark">
                    {recordAt.map((d) => d.filename).join(", ")}
                  </span>
                ) : (
                  <span className="text-ink-muted">
                    {marks.length === 1
                      ? "1 record"
                      : `${documents.filter((d) => d.status === "processed").length} records`}
                  </span>
                )}
              </p>
              {/* Room on the left for the numbers on each range's limits. */}
              <div ref={axis} className="relative ml-10 h-13 [grid-area:plot]">
                <div className={cn("absolute inset-0", intro && "sweep-in")}>
                  {/* A ruler: dates above, their notches on the edge the chart hangs from. */}
                  {ticks.map((tick) => (
                    <span
                      key={tick.day}
                      className={cn(
                        "absolute inset-y-0 whitespace-nowrap",
                        tick.year ? "font-semibold text-ink" : "text-ink-muted",
                        tick.minor && "max-lg:hidden",
                      )}
                      style={{ left: `${x(tick.day)}%` }}
                    >
                      <span className="absolute left-0 top-0 -translate-x-1/2">{tick.label}</span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute bottom-0 left-0 w-px",
                          tick.year ? "h-3 bg-ink-muted" : "h-1.5 bg-ink-faint",
                        )}
                      />
                    </span>
                  ))}
                  {marks.map(([date, docs]) => {
                    const left = x(toDay(date));
                    if (left < -0.5 || left > 100.5) return null;
                    return (
                      <Link
                        key={date}
                        href={`/documents#${docs[0].id}`}
                        aria-label={`${docs.map((d) => d.filename).join(", ")}, ${formatDay(date)}`}
                        onFocus={() => setAt(date)}
                        onBlur={() => setAt(null)}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setAt(date)}
                        onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
                        className="group absolute bottom-0 flex h-8 w-5 -translate-x-1/2 items-end justify-center"
                        style={{ left: `${left}%` }}
                      >
                        <span
                          className={cn(
                            "h-4 w-[3px] origin-bottom transition-[scale,background-color] duration-(--settle) ease-(--ease-settle)",
                            at === date ? "scale-y-[1.6] bg-mark" : "bg-ink-muted",
                          )}
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>
              <p className="text-right [grid-area:value] md:text-left">
                <span
                  key={at ?? "latest"}
                  className={cn("appear inline-block whitespace-nowrap", at && "font-semibold")}
                >
                  {at ? formatDay(at) : "Latest"}
                </span>
              </p>
            </div>
          </div>
        </div>
      </ViewTransition>

      <Body>
        <div
          className="relative"
          onPointerDown={(e) => {
            const onPlot = e.pointerType !== "mouse" && (e.target as HTMLElement).closest("[role=img]");
            finger.current = onPlot ? { x: e.clientX, drawn: false } : null;
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse") return follow(e.clientX);
            // Drawing a finger along a plot reads the dates off one by one; up and down still scrolls the page.
            const touch = finger.current;
            if (!touch || (!touch.drawn && Math.abs(e.clientX - touch.x) < 8)) return;
            touch.drawn = true;
            follow(
              Math.min(
                Math.max(e.clientX, axis.current!.getBoundingClientRect().left),
                axis.current!.getBoundingClientRect().right,
              ),
            );
          }}
          onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
          onClick={(e) => {
            // On touch, tapping a plot puts the crosshair there, and tapping the same date again lifts it.
            if ((e.target as HTMLElement).closest("a, button, table") || finger.current?.drawn) return;
            if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") follow(e.clientX, true);
          }}
        >
          {/* The chart is one long print, hanging from the ruler. */}
          <div
            aria-hidden="true"
            className="track pointer-events-none absolute inset-x-0 -bottom-8 top-0 max-md:hidden"
          >
            <div className="print relative h-full [grid-area:plot]">
              <div className={cn("brushed absolute -inset-x-5 inset-y-0", intro && "unroll")}>
                <div className="strip absolute inset-0" />
              </div>
              <Key provisional={provisional} className="absolute left-10 top-7 max-md:hidden" />
              <div className="absolute bottom-9 left-10 right-0 top-0">
                {years.map((day) => (
                  <span key={day} className="absolute inset-y-0 w-px bg-line" style={{ left: `${x(day)}%` }} />
                ))}
                {at && (
                  <span
                    className="absolute inset-y-0 z-10 w-px bg-ink/50 transition-[left] duration-(--quick) ease-out"
                    style={{ left: `${x(toDay(at))}%` }}
                  />
                )}
              </div>
            </div>
          </div>

          <Key provisional={provisional} className="print sheet pb-5 pt-5 md:hidden" />
          {panels.map((panel) => (
            <section
              key={panel.name}
              className="unfold relative -mx-4"
              data-open={panel.rows.some((r) => !hides(r.key))}
            >
              <div className="px-4">
                <h2 className="pb-4 pt-20 font-display text-xl max-md:pt-14 font-semibold">{panel.name}</h2>
                <ul className="max-md:print max-md:sheet">
                  {panel.rows.map((row) => (
                    <TimelineRow
                      key={row.key}
                      row={row}
                      visible={row.readings.filter((r) => r.date && inScope(r.date))}
                      x={x}
                      at={at}
                      intro={intro}
                      years={years}
                      filenames={filenames}
                      hidden={hides(row.key)}
                      called={called.key === row.key ? called.times : 0}
                    />
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
        <Footer />
      </Body>
    </>
  );
}
