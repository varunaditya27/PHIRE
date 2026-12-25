"use client";

import { ExternalLink, Pencil, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { api, type DocumentRead, type ObservationRead } from "@/lib/api";
import { formatDay } from "@/lib/dates";
import { capital, contentsOf, splitReading, standingOf } from "@/lib/readings";
import { messageOf } from "@/lib/use-load";
import { Button, Corrected, Outside, Problem } from "@/components/ui";

/** One result beside the original it was read from, and the means to put it right. */
function Result({
  fact,
  editing,
  onEdit,
  onDone,
  save,
}: {
  fact: ObservationRead;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  save: (value: string) => Promise<void>;
}) {
  const { main, unit } = splitReading(fact);
  const [value, setValue] = useState(main);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const place = standingOf(fact);
  const id = useId();
  const isResult = fact.type !== "medication" && fact.type !== "condition";

  const submit = async (next: string) => {
    if (next.trim() === main) return onDone();
    setSaving(true);
    setError(null);
    try {
      await save(next.trim());
      onDone();
    } catch (err) {
      setError(messageOf(err));
    }
    setSaving(false);
  };

  if (editing)
    return (
      <li className="border-t border-line py-4 first:border-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit(value);
          }}
          onKeyDown={(e) => {
            // Leaves the form, not the whole dialog.
            if (e.key !== "Escape") return;
            e.preventDefault();
            e.stopPropagation();
            onDone();
          }}
        >
          <label htmlFor={id} className="text-sm">
            {fact.name}
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-3">
            <input
              id={id}
              autoFocus
              onFocus={(e) => e.target.select()}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={100}
              autoComplete="off"
              className="h-10 w-28 rounded border border-line-strong bg-surface px-3 transition-colors hover:border-ink"
            />
            <span className="text-sm text-ink-muted">{unit}</span>
            <span className="ml-auto flex gap-2">
              <Button look="outline" onClick={onDone} disabled={saving} className="h-10 px-4">
                Cancel
              </Button>
              <Button type="submit" busy={saving} disabled={!value.trim()} className="h-10 px-4">
                Save
              </Button>
            </span>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-mark">
              {error}
            </p>
          )}
        </form>
      </li>
    );

  return (
    <li className="group/result grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-baseline gap-x-4 border-t border-line py-3 text-sm first:border-0">
      <span>{fact.name}</span>
      <span>
        {capital(main)} {unit}
        {place && place.side !== "in" && (
          <span className="block">
            <Outside place={place} />
          </span>
        )}
        <Corrected from={fact.corrected_from}>
          <button
            type="button"
            disabled={saving}
            onClick={() => void submit(fact.corrected_from!)}
            className="textlink ml-1.5"
          >
            {saving ? "Undoing" : "Undo"}
          </button>
        </Corrected>
        {error && (
          <span role="alert" className="block text-mark">
            {error}
          </span>
        )}
      </span>
      {isResult && (
        <button
          type="button"
          onClick={() => {
            setValue(main);
            onEdit();
          }}
          aria-label={`Correct ${fact.name}`}
          className="press -my-3 grid size-10 place-items-center self-center rounded text-ink-muted hover:bg-stain-soft/50 hover:text-ink md:pointer-fine:opacity-40 md:pointer-fine:focus-visible:opacity-100 md:pointer-fine:group-hover/result:opacity-100"
        >
          <Pencil strokeWidth={1.75} className="size-4" />
        </button>
      )}
    </li>
  );
}

/** The record as it was added, with what was read from it alongside. */
export function Original({
  doc,
  facts,
  onCorrected,
  onClose,
}: {
  doc: DocumentRead;
  facts: ObservationRead[];
  /** A value was changed; resolves once the page has the new facts. */
  onCorrected: () => Promise<void>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const isImage = doc.content_type.startsWith("image/");
  const titleId = useId();

  useEffect(() => {
    dialog.current?.showModal();
    let made: string | null = null;
    let gone = false;
    api.documents.file(doc.id).then(
      (file) => {
        if (gone) return;
        made = URL.createObjectURL(file);
        setUrl(made);
      },
      (err) => !gone && setError(messageOf(err)),
    );
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [doc.id]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="slip m-auto h-[min(60rem,94dvh)] max-h-none w-[min(84rem,calc(100vw-1.5rem))] max-w-none overflow-hidden text-ink"
    >
      <div className="grid h-full max-lg:grid-rows-[auto_minmax(0,46%)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-[auto_minmax(0,1fr)]">
        <header className="flex items-start gap-4 px-5 pb-4 pt-5 lg:col-start-2 lg:px-8 lg:pb-6 lg:pt-8">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-display text-xl font-semibold leading-snug wrap-anywhere">
              {doc.filename}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {doc.document_date && !doc.needs_date ? formatDay(doc.document_date) : "No date"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="press -mr-2 -mt-1.5 grid size-10 shrink-0 place-items-center rounded text-ink-muted hover:text-ink"
          >
            <X strokeWidth={1.75} className="size-5" />
          </button>
        </header>

        <div className="print relative min-h-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <div className="strip absolute inset-0" aria-hidden="true" />
          {error ? (
            <div className="relative grid h-full place-items-center p-6">
              <Problem message={error} />
            </div>
          ) : !url ? (
            <p role="status" className="late relative grid h-full place-items-center text-sm text-ink-muted">
              Opening the original
            </p>
          ) : isImage ? (
            <div
              tabIndex={0}
              role="group"
              aria-label="The original"
              className="appear relative h-full overflow-auto p-4 lg:p-8"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a local file that must not pass through an optimiser */}
              <img src={url} alt={`The original of ${doc.filename}`} className="mx-auto w-full max-w-3xl" />
            </div>
          ) : (
            <>
              <iframe
                src={`${url}#navpanes=0&view=FitH`}
                title={`The original of ${doc.filename}`}
                className="appear relative h-full w-full max-lg:hidden pointer-coarse:hidden"
              />
              {/* Phones can't show a PDF inside a page, so it opens on its own. */}
              <div className="relative grid h-full place-items-center p-6 lg:pointer-fine:hidden">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener"
                  className="press inline-flex h-11 items-center gap-2 rounded bg-solid px-5 text-sm font-medium text-solid-ink"
                >
                  Open the PDF
                  <ExternalLink strokeWidth={1.75} aria-hidden="true" className="size-4" />
                </a>
              </div>
            </>
          )}
        </div>

        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-8 max-lg:pt-5 lg:col-start-2 lg:px-8">
          {facts.length ? (
            <>
              <p className="pb-4 text-sm text-ink-muted">Something misread? Correct it here.</p>
              <ul>
                {contentsOf(facts).map((fact) => (
                  <Result
                    key={fact.id}
                    fact={fact}
                    editing={editing === fact.id}
                    onEdit={() => setEditing(fact.id)}
                    onDone={() => setEditing((now) => (now === fact.id ? null : now))}
                    save={async (value) => {
                      await api.documents.correct(doc.id, fact.id, value);
                      await onCorrected();
                    }}
                  />
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-ink-muted">Nothing for the timeline was found in this record.</p>
          )}
        </div>
      </div>
    </dialog>
  );
}
