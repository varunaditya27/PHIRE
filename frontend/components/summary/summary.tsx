"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { api, type DocumentRead, type ObservationRead } from "@/lib/api";
import { formatDay } from "@/lib/dates";
import { buildPanels, capital, describeRange, type Reading } from "@/lib/readings";
import { summaryOf, type Course, type Line } from "@/lib/summary";
import { useLoad } from "@/lib/use-load";
import { Band, Body, Footer } from "@/components/shell";
import { Button, buttonClass, Outside, Problem } from "@/components/ui";

const load = () => Promise.all([api.observations.list(), api.documents.list()]);

export function SummaryPage() {
  const { data, error, retry } = useLoad(load);
  if (data?.[0].length) return <Sheet observations={data[0]} documents={data[1]} />;
  return (
    <>
      <Band title="Summary">
        <div className="h-11" />
      </Band>
      <Body className="pt-10">
        {error ? (
          <Problem message={error} action="Try again" onAction={retry} />
        ) : data ? (
          <div className="mx-auto w-full max-w-[52rem] py-10">
            <h2 className="font-display text-2xl font-medium">Nothing to summarise yet</h2>
            <p className="mt-2 text-ink-muted">Add a lab report, prescription or discharge summary first.</p>
            <Link href="/documents" className={buttonClass("solid", "mt-6")}>
              Add a record
            </Link>
          </div>
        ) : (
          <div
            role="status"
            aria-label="Writing your summary"
            className="late slip mx-auto h-160 w-full max-w-[52rem]"
          />
        )}
        <Footer />
      </Body>
    </>
  );
}

/** Anything about a reading that its reader should weigh: a guessed date, or a value changed by hand. */
function Caveat({ reading }: { reading: Reading }) {
  const notes = [
    reading.provisional && "date not confirmed",
    reading.correctedFrom && `corrected by hand, first read as ${reading.correctedFrom}`,
  ].filter(Boolean);
  return notes.length ? <span className="block text-xs text-ink-muted">{capital(notes.join(", "))}</span> : null;
}

function Results({ title, lines }: { title: string; lines: Line[] }) {
  if (!lines.length) return null;
  return (
    <section className="mt-10 print:mt-6">
      <h2 className="break-after-avoid font-display text-xl font-semibold">{title}</h2>
      <table className="mt-3 print:mt-1 w-full text-sm tabular-nums">
        <thead className="text-left text-xs text-ink-muted max-md:sr-only">
          <tr className="*:pb-2 *:pr-4 *:font-normal">
            <th className="w-[23%]">Test</th>
            <th className="w-[26%]">Latest</th>
            <th className="w-[16%]">Printed range</th>
            <th>{lines.some((line) => line.before) && "Before"}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(({ row, latest, place, before }) => {
            const range = describeRange(latest.rangeText ?? row.printed)?.replace(/^Range /, "");
            return (
              <tr
                key={row.key}
                className="break-inside-avoid border-t border-line *:py-3 print:*:py-1.5 *:pr-4 *:align-baseline max-md:block max-md:py-4 max-md:*:block max-md:*:p-0"
              >
                <th scope="row" className="text-left font-normal">
                  {row.name}
                </th>
                <td>
                  <span className="font-semibold">
                    {capital(latest.value)} {row.unit}
                  </span>
                  {place && place.side !== "in" && (
                    <span className="block">
                      <Outside place={place} className="font-normal" />
                    </span>
                  )}
                  <span className="block text-xs text-ink-muted">{latest.date && formatDay(latest.date)}</span>
                  <Caveat reading={latest} />
                </td>
                <td className="text-ink-muted">
                  {range && <span className="md:hidden">Range </span>}
                  {range && (/^[A-Z]/.test(range) ? range : range.replace(/^\w/, (c) => c.toUpperCase()))}
                </td>
                <td className="text-ink-muted">
                  {before && <span className="md:hidden">Before: </span>}
                  {before}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function Courses({ title, courses }: { title: string; courses: Course[] }) {
  if (!courses.length) return null;
  return (
    <section className="mt-10 print:mt-6 break-inside-avoid">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <ul className="mt-3 print:mt-1 text-sm">
        {courses.map(({ name, detail, status, latest }) => (
          <li
            key={name}
            className="grid grid-cols-[23%_26%_1fr] items-baseline border-t border-line py-3 print:py-1.5 *:pr-4 max-md:block"
          >
            <span>{name}</span>
            <span className="max-md:block">{detail || status}</span>
            <span className="text-ink-muted max-md:block">
              {detail && status ? `${status}, ` : ""}
              {latest.date ? `${detail && status ? "last" : "Last"} mentioned ${formatDay(latest.date)}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Sheet({ observations, documents }: { observations: ObservationRead[]; documents: DocumentRead[] }) {
  const [name, setName] = useState("");
  const { outside, others, medicines, conditions } = useMemo(
    () => summaryOf(buildPanels(observations, documents)),
    [observations, documents],
  );
  const read = documents.filter((d) => d.status === "processed");
  const dates = read.flatMap((d) => (d.document_date && !d.needs_date ? [d.document_date] : [])).sort();
  const span = dates.length
    ? dates[0] === dates[dates.length - 1]
      ? `, dated ${formatDay(dates[0])}`
      : `, dated ${formatDay(dates[0])} to ${formatDay(dates[dates.length - 1])}`
    : "";

  return (
    <>
      <Band title="Summary">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-center">
          <Button onClick={() => window.print()}>
            <Printer strokeWidth={1.75} aria-hidden="true" className="size-4" />
            Print or save as PDF
          </Button>
          <p className="text-sm text-ink-muted">For your next visit to the doctor</p>
        </div>
      </Band>
      <Body className="pt-10 md:pt-14">
        <article className="paper-only appear slip mx-auto w-full max-w-[52rem] px-5 py-8 md:px-14 md:py-14">
          <header>
            <p className="font-display text-3xl font-medium">Health summary</p>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Your name. It is printed, but not saved."
              placeholder="Your name (printed, not saved)"
              autoComplete="off"
              className="mt-4 h-10 w-full max-w-sm border-b border-line-strong bg-transparent outline-none transition-colors placeholder:text-ink-muted hover:border-ink focus:border-ink print:placeholder-shown:hidden"
            />
            <p className="mt-4 print:mt-2 text-sm text-ink-muted">
              Prepared {formatDay(new Date().toLocaleDateString("en-CA"))} from {read.length}{" "}
              {read.length === 1 ? "record" : "records"}
              {span}.
            </p>
          </header>

          <Results title="Outside the printed range" lines={outside} />
          <Courses title="Medicines" courses={medicines} />
          <Courses title="Conditions" courses={conditions} />
          <Results title={outside.length ? "Other results" : "Results"} lines={others} />

          <p className="mt-10 print:mt-6 break-inside-avoid border-t border-line pt-4 print:pt-2 text-xs text-ink-muted">
            Read from the records by software, so please check anything important against the original. “Outside” means
            outside the range printed on that report, or flagged by the lab. This is not a diagnosis.
          </p>
        </article>
        <Footer />
      </Body>
    </>
  );
}
