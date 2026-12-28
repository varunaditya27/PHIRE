"use client";

import { Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type DocumentRead, type ObservationRead, type ProgressEvent } from "@/lib/api";
import { onGoTo } from "@/lib/goto";
import { describeContents } from "@/lib/readings";
import { messageOf, useLoad } from "@/lib/use-load";
import { FullPlate } from "@/components/print";
import { Band, Body, Footer } from "@/components/shell";
import { Button, Confirm, Problem } from "@/components/ui";
import { Original } from "./original";
import { Record } from "./record";

const TYPES = ["application/pdf", "image/png", "image/jpeg"];
const MAX_BYTES = 25 * 1024 * 1024; // the backend's UPLOAD_MAX_SIZE_BYTES

const load = () => Promise.all([api.documents.list(), api.observations.list()]);

export function Records() {
  const { data, error, retry } = useLoad(load);
  if (data) return <Shelf initial={data[0]} initialFacts={data[1]} />;
  return (
    <>
      <Band title="Records">
        <div className="h-11" />
      </Band>
      <Body className="pt-10">
        {error ? (
          <Problem message={error} action="Try again" onAction={retry} />
        ) : (
          <div role="status" aria-label="Loading your records" className="late">
            <div className="breathe">
              {[46, 38, 52].map((width) => (
                <div key={width} className="spine h-20 items-center border-t border-line max-md:grid-cols-[6rem_1fr]">
                  <span className="h-3 w-24 rounded-sm bg-line" />
                  <span className="h-3 rounded-sm bg-line" style={{ width: `${width}%` }} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Body>
    </>
  );
}

/** What needs the person first (being read, failed, undated), then newest record to oldest. */
function arrange(documents: DocumentRead[]): DocumentRead[] {
  const settled = (d: DocumentRead) => d.status === "processed" && !d.needs_date;
  return documents.toSorted(
    (a, b) => Number(settled(a)) - Number(settled(b)) || (b.document_date ?? "").localeCompare(a.document_date ?? ""),
  );
}

function Shelf({ initial, initialFacts }: { initial: DocumentRead[]; initialFacts: ObservationRead[] }) {
  const [documents, setDocuments] = useState(() => arrange(initial));
  const [facts, setFacts] = useState(initialFacts);
  const [progress, setProgress] = useState<{ [id: string]: ProgressEvent[] }>({});
  const [marks, setMarks] = useState<{ [id: string]: "entering" | "landed" | "leaving" }>({});
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [doomed, setDoomed] = useState<DocumentRead | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [hash] = useState(() => decodeURIComponent(window.location.hash.slice(1)));
  const [called, setCalled] = useState({ id: "", times: 0 });
  useEffect(() => onGoTo("record", (id) => setCalled(({ times }) => ({ id, times: times + 1 }))), []);
  const picker = useRef<HTMLInputElement>(null);
  const watching = useRef(new Set<string>());

  const mark = (id: string, as: "entering" | "landed" | "leaving") => setMarks((all) => ({ ...all, [id]: as }));

  /** Follows a record being read over SSE; when the stream ends, re-reads its row and what it added. */
  const watch = useCallback((id: string) => {
    if (watching.current.has(id)) return;
    watching.current.add(id);
    setProgress((all) => ({ ...all, [id]: [] }));
    api.documents
      .watch(id, (e) => setProgress((all) => ({ ...all, [id]: [...(all[id] ?? []), e] })))
      .catch(() => {}) // a dropped stream is not a failed record: its stored status decides
      .then(() => Promise.all([api.documents.get(id), api.observations.list()]))
      .then(([doc, observations]) => {
        setFacts(observations);
        setDocuments((all) => all.map((d) => (d.id === id ? doc : d)));
        if (doc.status === "processed") mark(id, "landed");
      })
      .catch((err) => setProblem(messageOf(err)))
      .finally(() => watching.current.delete(id));
  }, []);

  // Pick up records that were still being read when the page was opened.
  useEffect(() => {
    initial.filter((d) => d.status === "uploaded" || d.status === "processing").forEach((d) => watch(d.id));
  }, [initial, watch]);

  const add = async (files: File[]) => {
    const refused = files.filter((f) => !TYPES.includes(f.type) || f.size > MAX_BYTES);
    setProblem(
      refused.length
        ? `Not added: ${refused.map((f) => f.name).join(", ")}. Records must be PDF, PNG or JPEG, up to 25 MB.`
        : null,
    );
    setAdding(true);
    for (const file of files.filter((f) => !refused.includes(f))) {
      try {
        const { id, filename } = await api.documents.upload(file);
        mark(id, "entering");
        setDocuments((all) => [
          {
            id,
            filename,
            content_type: file.type,
            status: "uploaded",
            uploaded_at: new Date().toISOString(),
            processed_at: null,
            error_message: null,
            document_date: null,
            needs_date: false,
          },
          ...all,
        ]);
        watch(id);
      } catch (err) {
        setProblem(`${file.name} wasn't added. ${messageOf(err)}`);
      }
    }
    setAdding(false);
  };

  const readAgain = async (doc: DocumentRead) => {
    setProblem(null);
    try {
      await api.documents.process(doc.id);
      setDocuments((all) =>
        all.map((d) => (d.id === doc.id ? { ...d, status: "processing", error_message: null } : d)),
      );
      watch(doc.id);
    } catch (err) {
      setProblem(messageOf(err));
    }
  };

  const remove = async () => {
    if (!doomed) return;
    setDeleting(true);
    setProblem(null);
    try {
      await api.documents.remove(doomed.id);
      mark(doomed.id, "leaving");
      setTimeout(() => setDocuments((all) => all.filter((d) => d.id !== doomed.id)), 450);
      setFacts((all) => all.filter((o) => o.document_id !== doomed.id));
    } catch (err) {
      setProblem(messageOf(err));
    }
    setDeleting(false);
    setAsking(false);
  };

  const viewed = documents.find((d) => d.id === viewing);
  const doomedContents = doomed ? describeContents(facts.filter((o) => o.document_id === doomed.id)) : "";

  return (
    <>
      <Band title="Records">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-center">
          <Button look="solid" busy={adding} onClick={() => picker.current?.click()} className="group">
            <Plus
              strokeWidth={2}
              aria-hidden="true"
              className="size-4 transition-[rotate] duration-(--travel) ease-(--ease-settle) group-hover:rotate-90"
            />
            Add records
          </Button>
          <p className="text-sm text-ink-muted">
            <span className="max-md:hidden">Drop files anywhere. </span>PDF, PNG or JPEG, up to 25 MB
          </p>
          <input
            ref={picker}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            aria-label="Add records"
            tabIndex={-1}
            className="sr-only"
            onChange={(e) => {
              if (e.target.files?.length) void add([...e.target.files]);
              e.target.value = "";
            }}
          />
        </div>
      </Band>

      <Body className="pt-10">
        {problem && (
          <div className="mb-6">
            <Problem message={problem} action="Dismiss" onAction={() => setProblem(null)} />
          </div>
        )}

        {documents.length === 0 ? (
          <div className="indent py-10">
            <h2 className="font-display text-2xl font-medium">No records yet</h2>
            <p className="mt-2 max-w-md text-ink-muted">
              Add a lab report, prescription or discharge summary. It is read on this computer and never leaves it.
            </p>
          </div>
        ) : (
          <ul className="appear border-b border-line">
            {documents.map((doc) => (
              <Record
                // Called for by the finder, it starts over as if the page had been opened from a link to it.
                key={called.id === doc.id ? `${doc.id} ${called.times}` : doc.id}
                doc={doc}
                facts={facts.filter((o) => o.document_id === doc.id)}
                events={progress[doc.id] ?? []}
                linked={called.id === doc.id || (hash !== "" && (hash === doc.id || hash === doc.filename))}
                landed={marks[doc.id] === "landed"}
                entering={marks[doc.id] === "entering"}
                leaving={marks[doc.id] === "leaving"}
                onDelete={() => {
                  setDoomed(doc);
                  setAsking(true);
                }}
                onRetry={() => readAgain(doc)}
                onOriginal={() => setViewing(doc.id)}
                onDated={(updated) => {
                  setDocuments((all) => all.map((d) => (d.id === updated.id ? updated : d)));
                  mark(updated.id, "landed");
                }}
              />
            ))}
          </ul>
        )}
        <Footer />
      </Body>

      {viewed && (
        <Original
          doc={viewed}
          facts={facts.filter((o) => o.document_id === viewed.id)}
          onCorrected={async () => setFacts(await api.observations.list())}
          onClose={() => setViewing(null)}
        />
      )}
      <DropLayer onDrop={add} />
      <Confirm
        open={asking}
        title={`Delete ${doomed?.filename ?? "record"}?`}
        detail={
          doomedContents
            ? `This also removes its ${doomedContents.replace(/, (?=[^,]*$)/, " and ")} from your timeline.`
            : "This can't be undone."
        }
        confirm="Delete"
        cancel="Keep"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setAsking(false)}
      />
    </>
  );
}

/** The whole page accepts files. The stain spreads from where they were dragged in, and draws back if they leave. */
function DropLayer({ onDrop }: { onDrop: (files: File[]) => void }) {
  const [over, setOver] = useState<{ x: number; y: number } | null>(null);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  });

  useEffect(() => {
    let depth = 0;
    const carriesFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files") ?? false;
    const enter = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      depth += 1;
      if (depth > 1) return;
      setOrigin({ x: e.clientX, y: e.clientY });
      setOver({ x: e.clientX, y: e.clientY });
    };
    const leave = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      depth -= 1;
      if (depth === 0) setOver(null);
    };
    const over = (e: DragEvent) => carriesFiles(e) && e.preventDefault();
    const release = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setOrigin({ x: e.clientX, y: e.clientY });
      setOver(null);
      drop.current([...(e.dataTransfer?.files ?? [])]);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", release);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", release);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 print grid items-end p-[6vw] transition-[clip-path] duration-500 ease-(--ease-travel)"
      style={{ clipPath: `circle(${over ? "150vmax" : "0px"} at ${origin.x}px ${origin.y}px)` }}
    >
      <FullPlate plate="kidney" />
      <p className="relative font-display text-4xl font-medium md:text-5xl">Drop to add</p>
    </div>
  );
}
