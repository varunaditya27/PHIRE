"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Command } from "cmdk";
import { CornerDownLeft, MessageCircleQuestion, Search } from "lucide-react";
import { api, type DocumentRead } from "@/lib/api";
import { formatDay } from "@/lib/dates";
import { rank } from "@/lib/find";
import { whatIs } from "@/lib/glossary";
import { goTo } from "@/lib/goto";
import { buildPanels, capital, notableFlag, standing, type Panel, type Row } from "@/lib/readings";
import { Outside } from "@/components/ui";

const PAGES = [
  { name: "Timeline", href: "/" },
  { name: "Ask", href: "/chat" },
  { name: "Records", href: "/documents" },
  { name: "Evidence", href: "/search" },
  { name: "Summary for your doctor", href: "/summary" },
];

/** Kept between openings, so the list is there at once and then brought up to date. */
let kept: { panels: Panel[]; documents: DocumentRead[] } | null = null;

function Latest({ row }: { row: Row }) {
  const reading = row.readings[row.readings.length - 1];
  const place = row.kind === "span" ? null : standing(reading, row.printed);
  const status = row.kind === "span" && reading.flag !== reading.value ? notableFlag(reading.flag) : null;
  return (
    <span className="ml-auto flex shrink-0 justify-end gap-x-4 text-right">
      <span>
        {capital(reading.value)} {row.kind !== "span" && <span className="text-ink-muted">{row.unit}</span>}
      </span>
      <span className="w-36 text-left text-ink-muted max-md:hidden">
        {place && place.side !== "in" ? <Outside place={place} className="text-ink" /> : place?.words}
        {status && capital(status)}
      </span>
    </span>
  );
}

const group =
  "[&_[cmdk-group-heading]]:px-4 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-6 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-ink-muted";
const item =
  "group/item flex min-h-12 cursor-pointer items-center gap-3 rounded px-4 py-2 text-[0.9375rem] data-[selected=true]:bg-stain-soft/60";

/** Any result, medicine or record by name, from any page. */
export function Find({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [data, setData] = useState(kept);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    Promise.all([api.observations.list(), api.documents.list()]).then(
      ([observations, documents]) => {
        kept = { panels: buildPanels(observations, documents), documents };
        setData(kept);
      },
      // The pages say so themselves when the backend can't be reached. The finder still goes to them.
      () => setFailed(true),
    );
  }, []);

  const go = (href: string, then?: () => void) => {
    dialog.current?.close();
    then?.();
    if (href !== pathname) router.push(href);
  };

  const question = search.trim();
  const rows = data?.panels.flatMap((p) => p.rows.map((row) => ({ row, panel: p.name }))) ?? [];
  const results = rows.filter(({ row }) => row.kind !== "span");
  const spans = rows.filter(({ row }) => row.kind === "span");

  // Offered for something that reads like a question, or that matches nothing.
  const asks =
    question.includes(" ") ||
    (question !== "" &&
      !rows.some(({ row, panel }) => rank(row.name, question, [panel, whatIs(row.name) ?? ""])) &&
      !data?.documents.some((d) => rank(d.filename, question)));

  const list = (entries: typeof rows) =>
    entries.map(({ row, panel }) => (
      <Command.Item
        key={row.key}
        value={`${row.name}\n${row.key}`}
        keywords={[panel, whatIs(row.name) ?? ""]}
        onSelect={() => go("/", () => goTo("result", row.key))}
        className={item}
      >
        <span className="min-w-0 wrap-anywhere">{row.name}</span>
        <Latest row={row} />
      </Command.Item>
    ));

  return (
    <dialog
      ref={dialog}
      aria-label="Find"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="slip mx-auto mb-auto mt-[12dvh] w-[min(42rem,calc(100vw-1.5rem))] overflow-hidden text-ink max-md:mt-3"
    >
      <Command label="Find" filter={rank} loop className="flex max-h-[min(34rem,76dvh)] flex-col max-md:max-h-[60dvh]">
        <div className="flex items-center gap-3 border-b border-line px-6">
          <Search strokeWidth={1.75} aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
          <Command.Input
            autoFocus
            value={search}
            onValueChange={setSearch}
            placeholder="Find a result or record"
            className="h-16 w-full bg-transparent font-display text-xl outline-none placeholder:text-ink-muted max-md:text-lg"
          />
          <kbd aria-hidden="true" className="font-sans text-xs text-ink-muted pointer-coarse:hidden">
            Esc
          </kbd>
        </div>
        <Command.List className="scroll-py-3 overflow-y-auto overscroll-contain px-2 pb-4">
          {results.length > 0 && (
            <Command.Group heading="Results" className={group}>
              {list(results)}
            </Command.Group>
          )}
          {spans.length > 0 && (
            <Command.Group heading="Medicines and conditions" className={group}>
              {list(spans)}
            </Command.Group>
          )}
          {data && data.documents.length > 0 && (
            <Command.Group heading="Records" className={group}>
              {data.documents.map((doc) => (
                <Command.Item
                  key={doc.id}
                  value={`${doc.filename}\n${doc.id}`}
                  keywords={doc.document_date ? [formatDay(doc.document_date)] : []}
                  onSelect={() => go("/documents", () => goTo("record", doc.id))}
                  className={item}
                >
                  <span className="min-w-0 wrap-anywhere">{doc.filename}</span>
                  <span className="ml-auto shrink-0 text-ink-muted">
                    {doc.document_date && !doc.needs_date ? formatDay(doc.document_date) : "No date"}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {(data || failed) && (
            <Command.Group heading="Pages" className={group}>
              {PAGES.map((page) => (
                <Command.Item key={page.href} value={page.name} onSelect={() => go(page.href)} className={item}>
                  {page.name}
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {asks && (
            <Command.Group forceMount heading="Ask your records" className={group}>
              <Command.Item
                forceMount
                value="ask"
                onSelect={() => go(`/chat?q=${encodeURIComponent(question)}`)}
                className={item}
              >
                <MessageCircleQuestion
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="size-4 shrink-0 text-ink-muted"
                />
                <span className="min-w-0 wrap-anywhere">{question}</span>
                <CornerDownLeft
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="ml-auto size-4 shrink-0 text-ink-muted opacity-0 group-data-[selected=true]/item:opacity-100"
                />
              </Command.Item>
            </Command.Group>
          )}
        </Command.List>
      </Command>
    </dialog>
  );
}
