"use client";

import { useId, useState } from "react";
import { api, type DocumentRead } from "@/lib/api";
import { messageOf } from "@/lib/use-load";
import { Button } from "@/components/ui";

/** Asks for the date of a record that doesn't state one, instead of silently using the upload date. */
export function DateForm({ doc, onSaved }: { doc: DocumentRead; onSaved: (doc: DocumentRead) => void }) {
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onSaved(await api.documents.setDate(doc.id, date));
    } catch (err) {
      setError(messageOf(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <label htmlFor={id} className="text-alert">
        No date found. When was it issued?
      </label>
      <span className="flex gap-2">
        <input
          id={id}
          type="date"
          required
          value={date}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setDate(e.target.value)}
          className="h-10 min-w-40 rounded border border-line-strong bg-surface px-3 transition-colors hover:border-ink max-md:text-base"
        />
        <Button type="submit" busy={saving} disabled={!date} className="h-10 px-4">
          Save date
        </Button>
      </span>
      {error && (
        <p role="alert" className="w-full text-alert">
          {error}
        </p>
      )}
    </form>
  );
}
