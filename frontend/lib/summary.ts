// What a doctor needs from the timeline, as words and numbers on paper.

import { formatMonth } from "@/lib/dates";
import {
  capital,
  isOngoing,
  notableFlag,
  standing,
  type Panel,
  type Reading,
  type Row,
  type Standing,
} from "@/lib/readings";

export interface Line {
  row: Row;
  latest: Reading;
  place: Standing | null;
  /** "112 in Apr 2026, 131 in Jun 2025": the results before this one, newest first. */
  before: string;
}

export interface Course {
  name: string;
  detail: string;
  status: string;
  latest: Reading;
}

export interface Summary {
  outside: Line[];
  others: Line[];
  medicines: Course[];
  conditions: Course[];
}

const EARLIER = 3;

function toLine(row: Row): Line {
  const latest = row.readings[row.readings.length - 1];
  const earlier = row.readings
    .slice(0, -1)
    .filter((r) => r.date && r.date !== latest.date)
    .toReversed();
  return {
    row,
    latest,
    place: standing(latest, row.printed),
    before: earlier
      .slice(0, EARLIER)
      .map((r) => `${capital(r.value)} in ${formatMonth(r.date)}`)
      .join(", "),
  };
}

function toCourse(row: Row): Course {
  const latest = row.readings[row.readings.length - 1];
  const status = notableFlag(latest.flag);
  return {
    name: row.name,
    // A condition has no dose; the backend sends its status in that place.
    detail: latest.value !== latest.flag && latest.value !== "—" ? latest.value : "",
    status: status ? capital(status) : "",
    latest,
  };
}

export function summaryOf(panels: Panel[]): Summary {
  const rows = panels.filter((p) => p.name !== "Medications" && p.name !== "Conditions").flatMap((p) => p.rows);
  const lines = rows.map(toLine);
  const isOutside = (line: Line) => line.place !== null && line.place.side !== "in";
  // What is current comes first; what has ended is still worth knowing.
  const courses = (name: string) =>
    (panels.find((p) => p.name === name)?.rows ?? [])
      .toSorted((a, b) => Number(isOngoing(b)) - Number(isOngoing(a)))
      .map(toCourse);
  return {
    outside: lines.filter(isOutside),
    others: lines.filter((line) => !isOutside(line)),
    medicines: courses("Medications"),
    conditions: courses("Conditions"),
  };
}
