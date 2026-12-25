import { isOngoing, type Row, short } from "@/lib/readings";
import { cn } from "@/lib/utils";

interface PlotProps {
  row: Row;
  /** Where a day falls across the plot, in percent. */
  x: (day: number) => number;
  /** The date under the crosshair. */
  at: string | null;
  open: boolean;
}

const DOT =
  "absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-[scale,opacity] duration-(--settle) ease-(--ease-settle)";

function verticalScale({ readings, range, pressure }: Row) {
  const values = [
    ...readings.flatMap((r) => [r.num, r.low]),
    range?.lo || null,
    range?.hi,
    pressure?.high,
    pressure?.low,
  ].filter((v): v is number => v != null);
  const min = Math.min(...values);
  const max = Math.max(...values);
  // With no range to give it scale, a small wobble would fill the height and look like a swing.
  const least = range || pressure ? 0 : Math.abs(max) * 0.3;
  const room = Math.max((max - min) * 0.14, (least - (max - min)) / 2) || Math.abs(max) * 0.2 || 1;
  const [lo, hi] = [min - room, max + room];
  return (value: number) => 100 - ((value - lo) / (hi - lo)) * 100;
}

/** One row's readings on the shared time axis. Everything is placed in percent, so it stretches with its box. */
export function Plot({ row, x, at, open }: PlotProps) {
  const dated = row.readings.filter((r) => r.date);
  const dotState = (date: string) => cn(at === date && "scale-[1.7]", at && at !== date && "scale-[0.62]");
  const fill = (provisional: boolean, solid: string) =>
    provisional ? "border-[1.5px] border-current bg-ground" : solid;

  if (row.kind === "span") {
    const [first, last] = [dated[0], dated[dated.length - 1]];
    if (!first) return null;
    return (
      <div className="absolute inset-0 text-dye">
        {/* Still current in the latest record, so the line runs on instead of ending where the records do. */}
        {isOngoing(row) && (
          <span
            className="absolute -right-1 top-1/2 h-1 -translate-y-1/2 bg-linear-to-r from-current to-transparent opacity-60"
            style={{ left: `${x(last.day)}%` }}
          />
        )}
        <span
          className="absolute top-1/2 h-1 -translate-y-1/2 bg-current"
          style={{ left: `${x(first.day)}%`, width: `${x(last.day) - x(first.day)}%` }}
        />
        {dated.map((r) => (
          <span
            key={r.id}
            className={cn(DOT, "top-1/2 size-2.5", fill(r.provisional, "bg-current"), dotState(r.date))}
            style={{ left: `${x(r.day)}%` }}
          />
        ))}
      </div>
    );
  }

  if (row.kind === "text") {
    return (
      <div className="absolute inset-0">
        {dated.map((r) => (
          <span key={r.id} className="absolute top-1/2" style={{ left: `${x(r.day)}%` }}>
            <span className={cn(DOT, "left-0 top-0 size-2", fill(r.provisional, "bg-ink"), dotState(r.date))} />
            {/* A finding too long to print here is in the value column. */}
            {r.value.length <= 16 && (
              <span
                className={cn(
                  "absolute -translate-y-1/2 whitespace-nowrap text-xs text-ink-muted",
                  x(r.day) > 80 ? "right-2.5" : "left-2.5",
                )}
              >
                {r.value}
              </span>
            )}
          </span>
        ))}
      </div>
    );
  }

  const y = verticalScale(row);
  const points = dated.filter((r) => r.num !== null);
  const paired = points.some((r) => r.low !== null);
  const { range, pressure } = row;
  const floor = range?.lo || null; // "0 - 150" has no lower limit worth drawing
  const limits = [range?.hi, floor, pressure?.high, pressure?.low].filter((v): v is number => v != null);
  /** Whether a limit runs just above a point, where its label would sit. */
  const crossed = (value: number) => limits.some((l) => y(value) - y(l) > 0 && y(value) - y(l) < 17);
  // A long history opened up names its ends and extremes; the table under it has the rest.
  const nums = points.map((r) => r.num!);
  const named = (r: (typeof points)[number], i: number) =>
    points.length <= 12 ||
    i === 0 ||
    i === points.length - 1 ||
    i === nums.indexOf(Math.max(...nums)) ||
    i === nums.indexOf(Math.min(...nums));
  const since = { left: row.rangeSince === null ? "-0.25rem" : `${x(row.rangeSince)}%` };

  return (
    <div
      className={cn(
        "absolute inset-x-0 transition-[top,bottom] duration-(--travel) ease-(--ease-settle)",
        open ? "bottom-3 top-7" : "inset-y-1.5",
      )}
    >
      {range && (
        <div
          // An open-ended range ("under 100") fades out on the side that has no limit.
          className={cn(
            "absolute -right-1 border-stain-edge from-stain-soft",
            floor && range.hi !== null
              ? "pooled border-y"
              : range.hi !== null
                ? "border-t bg-linear-to-b"
                : "border-b bg-linear-to-t",
          )}
          style={{
            ...since,
            top: range.hi === null ? "-0.375rem" : `${y(range.hi)}%`,
            bottom: floor ? `${100 - y(floor)}%` : "-0.375rem",
          }}
        />
      )}
      {/* Blood pressure has a limit for each of its halves: one for the upper dots, one for the lower. */}
      {pressure && (
        <>
          <div
            className="absolute -right-1 border-t border-stain-edge bg-linear-to-b from-stain-soft"
            style={{ ...since, top: `${y(pressure.high)}%`, bottom: `${100 - y(pressure.low)}%` }}
          />
          <div
            className="absolute -bottom-1.5 -right-1 border-t border-stain-edge bg-linear-to-b from-stain-soft"
            style={{ ...since, top: `${y(pressure.low)}%` }}
          />
        </>
      )}
      {/* Each limit carries its number, so the range is read off the chart and not looked up beside it. */}
      {limits.map((limit, i) => (
        <span
          key={limit}
          aria-hidden="true"
          className={cn(
            "absolute -left-10 w-8 -translate-y-1/2 text-right text-xs tabular-nums text-ink-muted",
            i > 0 && Math.abs(y(limit) - y(limits[i - 1])) < 18 && !open && "opacity-0",
          )}
          style={{ top: `${y(limit)}%` }}
        >
          {short(limit)}
        </span>
      ))}
      {!paired && points.length > 1 && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          aria-hidden="true"
        >
          <polyline
            points={points.map((r) => `${x(r.day)},${y(r.num!)}`).join(" ")}
            fill="none"
            vectorEffect="non-scaling-stroke"
            className={cn(
              "stroke-ink transition-[stroke-width] duration-(--settle)",
              open ? "[stroke-width:2.25]" : "[stroke-width:1.5] group-hover/row:[stroke-width:2.25]",
            )}
          />
        </svg>
      )}
      {points.map((r, i) => (
        <span
          key={r.id}
          style={{
            left: `${x(r.day)}%`,
            top: `${y(r.num!)}%`,
            bottom: r.low === null ? undefined : `${100 - y(r.low)}%`,
          }}
          className="absolute"
        >
          {r.low !== null && (
            <span
              className={cn(
                "absolute inset-y-0 w-1 -translate-x-1/2 bg-ink/35 transition-opacity",
                at && at !== r.date && "opacity-40",
              )}
            />
          )}
          <span
            className={cn(
              DOT,
              "left-0 top-0",
              r === points[points.length - 1] ? "size-2.5" : "size-[7px]",
              fill(r.provisional, "bg-ink"),
              dotState(r.date),
            )}
          />
          {r.low !== null && (
            <span
              className={cn(
                DOT,
                "left-0 top-full",
                r === points[points.length - 1] ? "size-2.5" : "size-[7px]",
                fill(r.provisional, "bg-ink"),
                dotState(r.date),
              )}
            />
          )}
          <span
            className={cn(
              "absolute whitespace-nowrap text-xs tabular-nums transition-opacity duration-(--settle)",
              open && named(r, i) ? "opacity-100 delay-150" : "opacity-0",
              // Two values on one day: the second is labelled beside its point, clear of the line between them.
              points[i - 1]?.day === r.day && r.low === null
                ? x(r.day) < 12
                  ? "left-2.5 top-1"
                  : "right-2.5 -translate-y-1/2"
                : cn(
                    "left-0",
                    r.low !== null ? "bottom-[calc(100%+0.5rem)]" : crossed(r.num!) ? "top-2" : "bottom-2",
                    // Labels near an edge turn inwards.
                    x(r.day) < 6 ? "-translate-x-1" : x(r.day) > 94 ? "-translate-x-full" : "-translate-x-1/2",
                  ),
            )}
            aria-hidden="true"
          >
            {r.value}
          </span>
        </span>
      ))}
    </div>
  );
}
