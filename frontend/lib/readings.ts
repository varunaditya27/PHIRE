// Turns the flat list of observations into the rows of the timeline: one per metric, medication or condition,
// grouped into panels a patient would recognise.

import type { DocumentRead, ObservationRead } from "@/lib/api";
import { toDay } from "@/lib/dates";

export interface Range {
  lo: number | null;
  hi: number | null;
  /** The bound itself is inside: "≤ 5", as opposed to "< 5". */
  closed: boolean;
}

export interface Reading {
  id: string;
  date: string;
  day: number;
  /** What to print, without the unit. */
  value: string;
  /** Where to plot it. Blood pressure also has `low`, its diastolic half. */
  num: number | null;
  low: number | null;
  rangeText: string | null;
  flag: string | null;
  documentId: string | null;
  /** The record had no date of its own yet, so this sits at the upload date. */
  provisional: boolean;
  /** What was first read, if the value has been corrected by hand. */
  correctedFrom: string | null;
}

export interface Row {
  key: string;
  name: string;
  kind: "number" | "text" | "span";
  unit: string;
  readings: Reading[];
  range: Range | null;
  /** "< 120/80": an upper limit for each half of a blood pressure. */
  pressure: Pressure | null;
  /** The first day the latest range was printed. Before it another range applied, so this one isn't drawn there. */
  rangeSince: number | null;
  rangeText: string | null;
  /** The latest range exactly as printed. */
  printed: string | null;
}

export interface Pressure {
  high: number;
  low: number;
}

export interface Panel {
  name: string;
  rows: Row[];
}

const figure = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 4 });

/** Big value and small unit for a reading: the backend's `value` already ends with the unit ("138 mg/dL"). */
export function splitReading(obs: ObservationRead): { main: string; unit: string } {
  const unit = obs.unit ?? "";
  const value = obs.value ?? obs.status ?? "—";
  const main = (unit && value.endsWith(unit) ? value.slice(0, -unit.length).trim() : value) || value;
  return { main: /^\d{5,}$/.test(main) ? figure(Number(main)) : main, unit };
}

const NUMBER = String.raw`(\d+(?:\.\d+)?)`;
const BETWEEN = new RegExp(`${NUMBER}\\s*(?:-|to)\\s*${NUMBER}`, "gi");
const BOUND = new RegExp(
  `(<\\s*=|≤|up to|<|under|below|less than|>\\s*=|≥|at least|>|over|above|more than|greater than)\\s*${NUMBER}`,
  "gi",
);

/**
 * Bounds from a range as printed by the lab: "0 - 100", "< 200", ">= 40 mg/dL".
 *
 * Null unless the text holds exactly one interval. "Deficient: <20; Insufficient: 20-29; Sufficient: 30-100" has
 * three, and drawing any one of them as *the* range would misstate the report, so such text is only ever shown
 * as printed.
 */
export function parseRange(text: string | null): Range | null {
  if (!text || /\d\s*\/\s*\d/.test(text)) return null;
  const clean = text.replace(/,(?=\d{3})/g, "").replace(/[–—−]/g, "-");
  const between = [...clean.matchAll(BETWEEN)];
  const bounds = [...clean.replace(BETWEEN, " ").matchAll(BOUND)];
  if (between.length + bounds.length !== 1) return null;
  if (between.length) {
    const [lo, hi] = [Number(between[0][1]), Number(between[0][2])];
    return lo < hi ? { lo, hi, closed: true } : null;
  }
  const [, sign, digits] = bounds[0];
  const closed = /=|≤|≥|up to|at least/i.test(sign);
  return /^(<|≤|up|under|below|less)/i.test(sign)
    ? { lo: null, hi: Number(digits), closed }
    : { lo: Number(digits), hi: null, closed };
}

/**
 * A lab's range in words: "Range under 100", "Range 70 to 99". Whatever isn't one interval stays exactly as printed.
 */
export function describeRange(raw: string | null): string | null {
  if (!raw) return null;
  const range = parseRange(raw);
  if (range) {
    const { lo, hi, closed } = range;
    if (hi === null) return closed ? `Range ${figure(lo!)} or more` : `Range over ${figure(lo!)}`;
    if (lo) return `Range ${figure(lo)} to ${figure(hi)}`;
    return `Range ${closed ? "up to" : "under"} ${figure(hi)}`;
  }
  const pressure = /^<\s*(\d+\s*\/\s*\d+)\D*$/.exec(raw); // "< 120/80 mmHg"
  if (pressure) return `Range under ${pressure[1]}`;
  return raw.length > 20 || raw.includes(":") ? raw : `Range ${raw}`;
}

/** "< 120/80 mmHg". Anything less plain than that is only shown as printed. */
export function parsePressure(text: string | null): Pressure | null {
  const found = /^\s*<\s*(\d+)\s*\/\s*(\d+)[^\d/]*$/.exec(text ?? "");
  return found && { high: Number(found[1]), low: Number(found[2]) };
}

export interface Standing {
  side: "in" | "above" | "below" | "flagged";
  words: string;
}

type Measured = Pick<Reading, "num" | "low" | "rangeText" | "flag">;

/**
 * Where a result sits against the range printed with it, in words, so nobody has to compare the numbers themselves.
 * It repeats the report and measures the distance; it never says whether that is good or bad.
 */
export function standing(r: Measured, printed: string | null = r.rangeText): Standing | null {
  const text = r.rangeText ?? printed;
  const flag = notableFlag(r.flag);
  const urgent = flag && /critical/i.test(flag) ? `${capital(flag)}, ` : "";
  const by = (n: number) => figure(Number(n.toFixed(2)));

  const range = parseRange(text);
  const pressure = parsePressure(text);
  let side: Standing["side"] | null = null;
  let words = "";
  if (range && r.num !== null && r.low === null) {
    const { lo, hi, closed } = range;
    side = "in";
    if (hi !== null && (closed ? r.num > hi : r.num >= hi)) {
      side = "above";
      words = r.num === hi ? "At the limit" : `${by(r.num - hi)} above range`;
    } else if (lo !== null && (closed ? r.num < lo : r.num <= lo)) {
      side = "below";
      words = r.num === lo ? "At the limit" : `${by(lo - r.num)} below range`;
    }
  } else if (pressure && r.num !== null && r.low !== null) {
    const over = [
      [r.num, pressure.high],
      [r.low, pressure.low],
    ].filter(([value, limit]) => value >= limit);
    side = over.length ? "above" : "in";
    // Two numbers and two limits: say which one it is.
    words =
      over.length === 2
        ? "Both above range"
        : over.map(([v, l]) => (v === l ? "At the limit" : `${v} is above ${l}`))[0];
  }
  if (side === "above" || side === "below") return { side, words: urgent ? urgent + words.toLowerCase() : words };
  // The lab may flag what its printed range doesn't explain. Its word stands, as its word.
  if (flag) return { side: "flagged", words: `Flagged ${flag} by the lab` };
  return side && { side, words: "In range" };
}

/** The same, for a fact as it comes from the backend. */
export function standingOf(obs: ObservationRead): Standing | null {
  if (obs.type === "medication" || obs.type === "condition") return null;
  const [high, low] = splitReading(obs).main.split("/").map(Number);
  const num = obs.value_numeric ?? (Number.isFinite(high) ? high : null);
  return standing({
    num,
    low: Number.isFinite(low) ? low : null,
    rangeText: obs.reference_range,
    flag: obs.interpretation,
  });
}

const latestOf = (row: Row) => row.readings[row.readings.length - 1];

/** The latest result sits outside the lab's printed range, or carries the lab's own flag. Not a verdict of PHIRE's. */
export function isOutside(row: Row): boolean {
  if (row.kind === "span") return false;
  const place = standing(latestOf(row), row.printed);
  return place !== null && place.side !== "in";
}

/** The page in one sentence: how many of the latest results sit in their range, and which don't. */
export function overview(panels: Panel[]): { total: number; outside: Row[] } {
  const judged = panels
    .flatMap((p) => p.rows)
    .filter((row) => row.kind !== "span" && standing(latestOf(row), row.printed) !== null);
  return { total: judged.length, outside: judged.filter(isOutside) };
}

/** A medicine or condition the latest record still speaks of as current. */
export function isOngoing(row: Row): boolean {
  const status = latestOf(row).flag ?? "";
  return /^(active|continu\w*|ongoing|current|started|taking|chronic)\b/i.test(status.trim());
}

/** Other records' values for the same day, when they disagree with the one shown. */
export function alsoReported(row: Row, shown: Reading): string[] {
  const same = row.readings.filter((r) => r.date && r.date === shown.date && r.value !== shown.value);
  return [...new Set(same.map((r) => r.value))];
}

const PANELS: [name: string, pattern: RegExp][] = [
  ["Cholesterol", /cholesterol|triglycerid|\bldl\b|\bhdl\b|lipid|lipoprotein/i],
  ["Blood sugar", /a1c|glucose|sugar|insulin/i],
  ["Heart", /blood pressure|systolic|diastolic|heart rate|pulse|troponin/i],
  [
    "Kidney and salts",
    /creatinine|\bbun\b|urea|egfr|uric|sodium|potassium|chloride|co2|bicarb|calcium|magnesium|phosph|albumin.*ratio/i,
  ],
  [
    "Blood count",
    /h(a)?emoglobin|h(a)?ematocrit|\b[rw]bc\b|platelet|\bmc[vh]c?\b|\brdw\b|neutrophil|lymphocyte|ferritin|\biron\b/i,
  ],
  ["Thyroid", /\btsh\b|\bt[34]\b|thyro/i],
  ["Liver", /\balt\b|\bast\b|\balp\b|sgot|sgpt|bilirubin|albumin|phosphatase|total protein/i],
  ["Vitamins", /vitamin|\bb12\b|folate/i],
  ["Body", /height|weight|\bbmi\b|temperature|spo2|oxygen|respirat|vision|visual/i],
];
const OTHER = "Other results";
const PANEL_ORDER = [...PANELS.map(([name]) => name), OTHER, "Medications", "Conditions"];

function panelFor(obs: ObservationRead): string {
  if (obs.type === "medication") return "Medications";
  if (obs.type === "condition") return "Conditions";
  return PANELS.find(([, pattern]) => pattern.test(obs.name))?.[0] ?? OTHER;
}

const PRESSURE = /systolic|diastolic/i;
/** "Blood Pressure (Systolic, sitting)" and its diastolic twin share a stem: "Blood Pressure (sitting)". */
const pressureStem = (name: string) =>
  name
    .replace(PRESSURE, "")
    .replace(/\(\s*,?\s*/, "(")
    .replace(/\(\s*\)/, "")
    .replace(/\s+/g, " ")
    .trim();

function toReading(obs: ObservationRead, undatedDocs: Set<string>): Reading {
  const date = obs.observed_date ?? "";
  return {
    id: obs.id,
    date,
    day: date ? toDay(date) : NaN,
    value: splitReading(obs).main,
    num: obs.value_numeric,
    low: null,
    rangeText: obs.reference_range,
    flag: obs.type === "medication" || obs.type === "condition" ? obs.status : obs.interpretation,
    documentId: obs.document_id,
    provisional: obs.document_id !== null && undatedDocs.has(obs.document_id),
    correctedFrom: obs.corrected_from ?? null,
  };
}

export function buildPanels(observations: ObservationRead[], documents: DocumentRead[]): Panel[] {
  const undated = new Set(documents.filter((d) => d.needs_date).map((d) => d.id));
  const rows = new Map<string, { panel: string; row: Row }>();

  // The backend stores "148/92" three times: as written, and as a systolic and a diastolic number.
  // The two numbers become one row, and the written one only lends its range and flag.
  const halves = new Map<string, { high?: ObservationRead; low?: ObservationRead }>();
  const slot = (o: ObservationRead) => `${pressureStem(o.name).toLowerCase()}|${o.document_id}|${o.observed_date}`;
  for (const o of observations) {
    if (!PRESSURE.test(o.name)) continue;
    const pair = halves.get(slot(o)) ?? {};
    pair[/systolic/i.test(o.name) ? "high" : "low"] = o;
    halves.set(slot(o), pair);
  }
  const written = new Map<string, ObservationRead>();
  for (const o of observations) if (!PRESSURE.test(o.name) && halves.has(slot(o))) written.set(slot(o), o);

  const add = (obs: ObservationRead, reading: Reading, name: string) => {
    // The same test in mg/dL and in mmol/L is two rows: their numbers can't share a scale.
    const unit = (obs.unit ?? "").toLowerCase().replace(/\s/g, "").replace(/[µμ]/g, "u");
    const key = `${obs.type}:${name.toLowerCase()}:${unit}`;
    const entry = rows.get(key) ?? {
      panel: panelFor(obs),
      row: {
        key,
        name,
        kind: "text",
        unit: "",
        readings: [],
        range: null,
        pressure: null,
        rangeSince: null,
        rangeText: null,
        printed: null,
      },
    };
    entry.row.readings.push(reading);
    if (obs.unit) entry.row.unit = obs.unit;
    rows.set(key, entry);
  };

  for (const obs of observations) {
    const pair = halves.get(slot(obs));
    if (!PRESSURE.test(obs.name)) {
      if (!pair) add(obs, toReading(obs, undated), obs.name);
      continue;
    }
    if (!pair?.high || !pair.low) {
      add(obs, toReading(obs, undated), obs.name);
      continue;
    }
    if (obs !== pair.high) continue;
    const source = written.get(slot(obs));
    const reading = toReading(obs, undated);
    add(
      obs,
      {
        ...reading,
        value: `${splitReading(pair.high).main}/${splitReading(pair.low).main}`,
        low: pair.low.value_numeric,
        rangeText: source?.reference_range ?? obs.reference_range,
        flag: source?.interpretation ?? obs.interpretation,
        correctedFrom: source?.corrected_from ?? null,
      },
      pressureStem(obs.name) || "Blood Pressure",
    );
  }

  const panels = new Map<string, Row[]>();
  for (const { panel, row } of rows.values()) {
    row.readings.sort((a, b) => a.date.localeCompare(b.date));
    const isSpan = panel === "Medications" || panel === "Conditions";
    row.kind = isSpan ? "span" : row.readings.some((r) => r.num !== null) ? "number" : "text";
    const printed = row.readings.findLast((r) => r.rangeText)?.rangeText ?? null;
    row.range = row.kind === "number" ? parseRange(printed) : null;
    row.pressure = row.readings.some((r) => r.low !== null) ? parsePressure(printed) : null;
    row.printed = printed;
    row.rangeText = describeRange(printed);
    const other = row.readings.findLastIndex((r) => r.rangeText && describeRange(r.rangeText) !== row.rangeText);
    row.rangeSince = other < 0 ? null : (row.readings.slice(other + 1).find((r) => r.rangeText)?.day ?? null);
    panels.set(panel, [...(panels.get(panel) ?? []), row]);
  }
  return PANEL_ORDER.filter((name) => panels.has(name)).map((name) => ({
    name,
    // Most history first; among equals, whatever moved most.
    rows: panels
      .get(name)!
      .sort(
        (a, b) => b.readings.length - a.readings.length || movement(b) - movement(a) || a.name.localeCompare(b.name),
      ),
  }));
}

function movement(row: Row): number {
  const values = row.readings.map((r) => r.num).filter((n): n is number => n !== null);
  return values.length > 1 && values[0] ? Math.abs((values[values.length - 1] - values[0]) / values[0]) : 0;
}

/** How the latest reading compares with the first, in words: "Down 77 since Aug 2024". Null with nothing to compare. */
export function changeSince(row: Row): { change: string; since: string } | null {
  const numeric = row.readings.filter((r) => r.num !== null && r.date);
  if (row.kind !== "number" || numeric.length < 2) return null;
  const [first, last] = [numeric[0], numeric[numeric.length - 1]];
  if (first.date === last.date) return null;
  const decimals = Math.min(2, Math.max(...numeric.map((r) => String(r.num).split(".")[1]?.length ?? 0)));
  const moved = (a: number, b: number) => Number((b - a).toFixed(decimals));
  const parts = [moved(first.num!, last.num!)];
  if (first.low !== null && last.low !== null) parts.push(moved(first.low, last.low));
  const size = parts.map((d) => figure(Math.abs(d))).join("/");
  const change = parts.every((d) => d === 0)
    ? "No change"
    : parts.every((d) => d <= 0)
      ? `Down ${size}`
      : parts.every((d) => d >= 0)
        ? `Up ${size}`
        : parts.map((d) => (d > 0 ? `+${figure(d)}` : d < 0 ? `−${figure(-d)}` : "0")).join("/"); // one half up, one down
  return { change, since: first.date };
}

/** What a record put on the timeline: "14 results, 2 medications". */
export function describeContents(observations: ObservationRead[]): string {
  const count = (n: number, one: string, many = `${one}s`) => (n ? `${n} ${n === 1 ? one : many}` : null);
  const of = (type: ObservationRead["type"]) => observations.filter((o) => o.type === type).length;
  const results = contentsOf(observations).length - of("medication") - of("condition");
  return [count(results, "result"), count(of("medication"), "medication"), count(of("condition"), "condition")]
    .filter(Boolean)
    .join(", ");
}

/** A record in one line: "12 results, 1 outside range". What else it holds is there when it is opened. */
export function summarise(facts: ObservationRead[]): string {
  const results = contentsOf(facts).filter((f) => f.type !== "medication" && f.type !== "condition");
  if (!results.length) return describeContents(facts);
  const outside = results.filter((f) => (standingOf(f)?.side ?? "in") !== "in").length;
  if (results.length === 1) return outside ? "1 result, outside range" : "1 result";
  return `${results.length} results${outside ? `, ${outside} outside range` : ""}`;
}

/** A record's facts as printed on it: without the systolic and diastolic numbers split out of "148/92". */
export function contentsOf(observations: ObservationRead[]): ObservationRead[] {
  const names = new Set(observations.map((o) => o.name.toLowerCase()));
  return observations.filter((o) => !PRESSURE.test(o.name) || !names.has(pressureStem(o.name).toLowerCase()));
}

const FLAGS: Record<string, string> = {
  h: "high",
  l: "low",
  hh: "critical high",
  ll: "critical low",
  a: "abnormal",
  n: "normal",
};

/** The lab's own flag ("high", "H", "LOW"), in words, when it says something. */
export function notableFlag(flag: string | null): string | null {
  if (!flag) return null;
  const word = FLAGS[flag.trim().toLowerCase()] ?? (flag === flag.toUpperCase() ? flag.toLowerCase() : flag);
  return /^(normal|unspecified|unknown)$/i.test(word) ? null : word;
}

/** Where a result sits against its own printed range: 0 at the lower limit, 1 at the upper. Null when there is no range to say. */
export function againstRange(obs: ObservationRead): number | null {
  const pressure = parsePressure(obs.reference_range);
  const halves = splitReading(obs).main.split("/").map(Number);
  // Whichever half of a blood pressure comes nearer its limit, or goes further past it.
  if (pressure && halves.length === 2 && halves.every(Number.isFinite))
    return Math.min(1.55, Math.max(halves[0] / pressure.high, halves[1] / pressure.low));
  const range = parseRange(obs.reference_range);
  const value = Number.parseFloat(splitReading(obs).main);
  if (!range || !Number.isFinite(value) || !/^\d+(\.\d+)?$/.test(splitReading(obs).main)) return null;
  const lo = range.lo ?? 0;
  const hi = range.hi ?? lo * 2;
  return hi > lo ? Math.min(1.55, Math.max(-0.55, (value - lo) / (hi - lo))) : null;
}

/** A limit short enough for the edge of a chart: "100", "5.6", "450k". */
export const short = (n: number) =>
  n >= 10_000 ? n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 }).toLowerCase() : figure(n);

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function questionFor(row: Row): string {
  if (row.kind === "span") return `What do my records say about ${row.name}?`;
  return row.readings.length > 1 ? `How has my ${row.name} changed?` : `What was my ${row.name} result?`;
}

/** Openers for an empty conversation: the best-documented row of each panel. */
export function openers(panels: Panel[], limit = 4): string[] {
  return panels
    .map((p) => p.rows[0])
    .sort((a, b) => b.readings.length - a.readings.length)
    .slice(0, limit)
    .map(questionFor);
}
