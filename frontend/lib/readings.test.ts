import assert from "node:assert/strict";
import { test } from "node:test";
import type { Claim, ObservationRead } from "@/lib/api";
import { segmentAnswer } from "@/lib/claims";
import { ticksBetween, toDay } from "@/lib/dates";
import { rank } from "@/lib/find";
import { summaryOf } from "@/lib/summary";
import { whatIs } from "@/lib/glossary";
import {
  againstRange,
  alsoReported,
  buildPanels,
  changeSince,
  describeRange,
  isOutside,
  notableFlag,
  overview,
  parsePressure,
  parseRange,
  standing,
  summarise,
} from "@/lib/readings";

let id = 0;
const lab = (
  name: string,
  value: string,
  num: number | null,
  more: Partial<ObservationRead> = {},
): ObservationRead => ({
  id: `o${id++}`,
  document_id: "d1",
  type: "lab",
  name,
  value,
  value_numeric: num,
  unit: "mg/dL",
  reference_range: null,
  interpretation: null,
  status: null,
  observed_date: "2026-01-01",
  ...more,
});
const rowsOf = (observations: ObservationRead[]) => buildPanels(observations, []).flatMap((p) => p.rows);

test("a range printed as one interval is read", () => {
  const cases: [string, number | null, number | null, string][] = [
    ["0 - 100", 0, 100, "Range up to 100"],
    ["< 200", null, 200, "Range under 200"],
    ["≤ 5", null, 5, "Range up to 5"],
    [">40 mg/dL", 40, null, "Range over 40"],
    [">= 90 mL/min/1.73m2", 90, null, "Range 90 or more"],
    ["4.0–5.6 %", 4, 5.6, "Range 4 to 5.6"],
    ["150,000 - 450,000", 150000, 450000, "Range 150,000 to 450,000"],
    ["150-450 x10^3/uL", 150, 450, "Range 150 to 450"],
    ["Non-diabetic: < 5.7", null, 5.7, "Range under 5.7"],
  ];
  for (const [text, lo, hi, words] of cases) {
    const range = parseRange(text);
    assert.deepEqual([range?.lo, range?.hi], [lo, hi], text);
    assert.equal(describeRange(text), words);
  }
});

test("a range with several tiers is never reduced to one of them", () => {
  for (const text of [
    "Deficient: <20; Insufficient: 20-29; Sufficient: 30-100",
    ">= 90 (normal), 60-89 mildly decreased",
    "13.0-17.0 (M) 12.0-15.0 (F)",
    "Normal 4.0-5.6, Prediabetes 5.7-6.4",
  ]) {
    assert.equal(parseRange(text), null, text);
    assert.equal(describeRange(text), text);
  }
});

test("text that is not an interval stays as printed", () => {
  assert.equal(parseRange("< 120/80"), null);
  assert.equal(describeRange("< 120/80 mmHg"), "Range under 120/80");
  assert.equal(describeRange("Nil"), "Range Nil");
  assert.equal(parseRange("100 - 0"), null);
  assert.equal(describeRange(null), null);
});

test("systolic and diastolic become one row that keeps the written range and flag", () => {
  const rows = rowsOf([
    lab("Blood Pressure", "148/92 mmHg", null, { unit: "mmHg", reference_range: "< 120/80", interpretation: "high" }),
    lab("Blood Pressure (Systolic)", "148 mmHg", 148, { unit: "mmHg" }),
    lab("Blood Pressure (Diastolic)", "92 mmHg", 92, { unit: "mmHg" }),
  ]);
  assert.equal(rows.length, 1);
  const [reading] = rows[0].readings;
  assert.deepEqual([reading.value, reading.num, reading.low, reading.flag], ["148/92", 148, 92, "high"]);
  assert.equal(rows[0].rangeText, "Range under 120/80");
});

test("the same test in two units is two rows", () => {
  const rows = rowsOf([lab("Glucose", "96 mg/dL", 96), lab("Glucose", "5.3 mmol/L", 5.3, { unit: "mmol/L" })]);
  assert.equal(rows.length, 2);
});

test("records that disagree about a day are both reported", () => {
  const [row] = rowsOf([lab("LDL", "162 mg/dL", 162), lab("LDL", "131 mg/dL", 131, { document_id: "d2" })]);
  assert.deepEqual(alsoReported(row, row.readings[1]), [row.readings[0].value]);
});

test("change runs from the first reading to the last, at the precision printed", () => {
  const [row] = rowsOf([
    lab("HbA1c", "6.4 %", 6.4, { unit: "%", observed_date: "2025-02-03" }),
    lab("HbA1c", "5.5 %", 5.5, { unit: "%", observed_date: "2026-10-09" }),
  ]);
  assert.deepEqual(changeSince(row), { change: "Down 0.9", since: "2025-02-03" });
});

test("outside range follows the printed range or the lab's flag, and nothing else", () => {
  const outside = (more: Partial<ObservationRead>) => isOutside(rowsOf([lab("X", "101 mg/dL", 101, more)])[0]);
  assert.equal(outside({ reference_range: "70 - 99" }), true);
  assert.equal(outside({ reference_range: "70 - 120" }), false);
  assert.equal(outside({ interpretation: "H" }), true);
  assert.equal(outside({ reference_range: "Low <20; Normal 20-50; High >50" }), false);
  assert.equal(outside({}), false);
});

test("flags are spelled out", () => {
  assert.deepEqual(["H", "LOW", "high", "N", "normal", null].map(notableFlag), [
    "high",
    "low",
    "high",
    null,
    null,
    null,
  ]);
});

test("each kept claim is found again in the answer, and dropped ones are not", () => {
  const claim = (statement: string, status: Claim["status"], confidence: number): Claim => ({
    id: null,
    statement,
    status,
    confidence,
    source_url: null,
    source_filename: null,
    source_filenames: [],
    source_span: null,
  });
  const { segments, cited } = segmentAnswer("Your LDL is 94 mg/dL. Your HDL is 48.", [
    claim("Your LDL is 94 mg/dL", "SUPPORTED", 0.9),
    claim("You are cured", "UNSUPPORTED", 0.1),
    claim("Your HDL is 48.", "DERIVED", 0.8),
  ]);
  assert.deepEqual(
    segments.map((s) => [s.n, s.text]),
    [
      [1, "Your LDL is 94 mg/dL."],
      [2, "Your HDL is 48."],
    ],
  );
  assert.equal(cited.length, 2);
});

test("an axis has a readable number of ticks at any length", () => {
  for (const to of ["2026-01-09", "2026-06-01", "2028-01-01", "2036-01-01", "2076-01-01"]) {
    const { length } = ticksBetween(toDay("2026-01-01") - 6, toDay(to) + 6);
    assert.ok(length >= 2 && length <= 14, `${to}: ${length}`);
  }
});

test("a result is placed against its own printed range, and only when it has one", () => {
  const at = (value: string, range: string | null) =>
    againstRange(lab("Glucose", value, Number.parseFloat(value), { reference_range: range }));
  assert.equal(at("85", "70 - 100"), 0.5);
  assert.equal(at("50", "< 100"), 0.5);
  assert.equal(at("40", "> 40"), 0);
  assert.equal(at("900", "70 - 100"), 1.55);
  assert.equal(at("85", null), null);
  assert.equal(at("124/79", "< 120"), null);
  assert.equal(at("Negative", "70 - 100"), null);
});

test("a result is put in words against the range printed with it", () => {
  const words = (num: number, rangeText: string | null, flag: string | null = null, low: number | null = null) =>
    standing({ num, low, rangeText, flag })?.words ?? null;
  assert.equal(words(94, "< 100"), "In range");
  assert.equal(words(101, "70 - 99"), "2 above range");
  assert.equal(words(5.7, "4.0 - 5.6"), "0.1 above range");
  assert.equal(words(38, "> 40"), "2 below range");
  assert.equal(words(200, "< 200"), "At the limit");
  assert.equal(words(200, "<= 200"), "In range");
  assert.equal(words(188, "< 140", "critical high"), "Critical high, 48 above range");
  assert.equal(words(85, "70 - 99", "H"), "Flagged high by the lab");
  assert.equal(words(85, null, "L"), "Flagged low by the lab");
  assert.equal(words(85, null), null);
  assert.equal(words(25, "Deficient: <20; Insufficient: 20-29; Sufficient: 30-100"), null);
});

test("either half of a blood pressure can put it above its range", () => {
  const side = (num: number, low: number) => standing({ num, low, rangeText: "< 120/80 mmHg", flag: null })?.side;
  assert.deepEqual([side(118, 76), side(124, 79), side(118, 84), side(120, 70)], ["in", "above", "above", "above"]);
  const say = (num: number, low: number) => standing({ num, low, rangeText: "< 120/80", flag: null })?.words;
  assert.deepEqual(
    [say(124, 79), say(118, 84), say(148, 92)],
    ["124 is above 120", "84 is above 80", "Both above range"],
  );
  assert.equal(parsePressure("90/60 - 120/80"), null);
});

test("the overview counts only results that can be compared with something", () => {
  const panels = buildPanels(
    [
      lab("LDL", "94 mg/dL", 94, { reference_range: "< 100" }),
      lab("Glucose", "101 mg/dL", 101, { reference_range: "70 - 99" }),
      lab("Mystery", "7 mg/dL", 7),
    ],
    [],
  );
  const { total, outside } = overview(panels);
  assert.deepEqual([total, outside.map((r) => r.name)], [2, ["Glucose"]]);
  const facts = [lab("A", "1 x", 1, { reference_range: "0 - 2" }), lab("B", "3 x", 3, { reference_range: "0 - 2" })];
  assert.equal(summarise(facts), "2 results, 1 outside range");
  assert.equal(summarise(facts.slice(0, 1)), "1 result");
});

test("a range is only drawn for the time it was the printed one", () => {
  const [row] = rowsOf([
    lab("TSH", "2", 2, { observed_date: "2024-01-01", reference_range: "0.4 - 4.0" }),
    lab("TSH", "3", 3, { observed_date: "2025-01-01", reference_range: "0.5 - 5.0" }),
    lab("TSH", "3", 3, { observed_date: "2026-01-01", reference_range: "0.5 - 5.0" }),
  ]);
  assert.equal(row.rangeSince, toDay("2025-01-01"));
});

test("a test is explained by what it measures, and never mistaken for another", () => {
  assert.match(whatIs("Hemoglobin A1c")!, /blood sugar/);
  assert.match(whatIs("Haemoglobin")!, /oxygen/);
  assert.match(whatIs("Urine Protein")!, /urine/);
  assert.equal(whatIs("Urine Glucose"), null);
  assert.equal(whatIs("Something else"), null);
});

test("the finder matches names first, then what a test is for", () => {
  const glucose = ["Blood sugar", whatIs("Glucose")!];
  assert.equal(rank("Glucose\nid", "gluc", glucose), 1);
  assert.equal(rank("Glucose\nid", "blood sugar", glucose), 0.25);
  assert.equal(rank("Glucose\na1c0-uuid", "a1c", glucose), 0);
  assert.equal(rank("Blood Pressure\nid", "bp"), 0.5);
  assert.equal(rank("apollo_panel_Oct2026.pdf\nid", "panel oct"), 1);
});

test("a doctor's summary leads with what is outside, and says what was corrected", () => {
  const range = { reference_range: "< 100" };
  const { outside, others, medicines } = summaryOf(
    buildPanels(
      [
        lab("LDL", "112 mg/dL", 112, { ...range, observed_date: "2026-04-17" }),
        lab("LDL", "131 mg/dL", 131, { ...range, observed_date: "2025-06-20" }),
        lab("Glucose", "96 mg/dL", 96, { ...range, corrected_from: "9.6" }),
        lab("Metformin", "500 mg", null, { type: "medication", unit: null, status: "discontinued" }),
        lab("Atorvastatin", "20 mg", null, { type: "medication", unit: null, status: "continued" }),
      ],
      [],
    ),
  );
  assert.deepEqual([outside.map((l) => l.row.name), others.map((l) => l.row.name)], [["LDL"], ["Glucose"]]);
  assert.equal(outside[0].before, "131 in Jun 2025");
  assert.equal(others[0].latest.correctedFrom, "9.6");
  assert.deepEqual(
    medicines.map((m) => `${m.name}, ${m.detail}, ${m.status}`),
    ["Atorvastatin, 20 mg, Continued", "Metformin, 500 mg, Discontinued"],
  );
});
