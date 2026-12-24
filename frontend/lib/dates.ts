// Dates arrive as ISO strings ("2026-03-12"); all date maths here is in whole days, UTC, so a reading never
// slips to the previous day in another timezone.

const DAY = 86_400_000;

export const toDay = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY;

const dayFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

/** "12 Mar 2026" */
export const formatDay = (iso: string) => dayFormat.format(toDay(iso) * DAY);
/** "Mar 2026" */
export const formatMonth = (iso: string) => monthFormat.format(toDay(iso) * DAY);

const stampFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
/** "12 Mar, 4:30 pm" in the reader's own timezone; the backend's naive timestamps are UTC. */
export const formatStamp = (iso: string) =>
  stampFormat.format(new Date(/(Z|[+-]\d\d:\d\d)$/.test(iso) ? iso : `${iso}Z`));

/** The models write dates as "2026-10-09"; people read "9 Oct 2026". */
export const readableDates = (text: string) =>
  text.replace(/\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/g, (iso) => formatDay(iso));

export interface Tick {
  day: number;
  label: string;
  /** Starts a year, so it carries the year instead of a month name. */
  year: boolean;
  /** Left out where there is little room. */
  minor: boolean;
}

/** Day, month or year marks for a span, spaced so that about a dozen fit. */
export function ticksBetween(from: number, to: number): Tick[] {
  const months = (to - from) / 30.44;
  const ticks: Tick[] = [];
  if (months < 2.5) {
    const step = Math.max(1, Math.ceil((to - from) / 6));
    for (let day = Math.ceil(from); day <= to; day += step) {
      const label = new Date(day * DAY).toLocaleString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
      ticks.push({ day, label, year: false, minor: ticks.length % 2 === 1 });
    }
    return ticks;
  }
  const step = months <= 14 ? 1 : months <= 40 ? 3 : months <= 80 ? 6 : 12 * Math.ceil(months / 144);
  const start = new Date(from * DAY);
  for (let i = -(start.getUTCMonth() % step); ; i += step) {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    const day = date.getTime() / DAY;
    if (day > to) return ticks;
    if (day < from) continue;
    const month = date.getUTCMonth();
    const year = month === 0;
    const label = year
      ? String(date.getUTCFullYear())
      : date.toLocaleString("en-IN", { month: "short", timeZone: "UTC" });
    const minor = step === 1 ? month % 3 !== 0 : year ? step >= 12 && ticks.length % 2 === 1 : month !== 6;
    ticks.push({ day, label, year, minor });
  }
}
