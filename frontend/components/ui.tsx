"use client";

import { useEffect, useId, useRef } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Standing } from "@/lib/readings";
import { cn } from "@/lib/utils";

const LOOKS = {
  solid: "bg-solid text-solid-ink hover:bg-solid-hover",
  outline: "border border-line-strong hover:border-ink hover:bg-surface",
  alert: "bg-mark text-surface hover:opacity-90",
};

export const buttonClass = (look: keyof typeof LOOKS, className?: string) =>
  cn(
    "press inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded px-5 text-sm font-medium",
    "disabled:cursor-not-allowed",
    LOOKS[look],
    className,
  );

/** Nothing to act on yet: the button is an outline that fills in when it becomes useful. */
const IDLE = {
  solid: "disabled:bg-ground disabled:text-ink-muted disabled:inset-ring disabled:inset-ring-line",
  outline: "disabled:text-ink-muted",
  alert: "disabled:opacity-50",
};

export function Button({
  look = "solid",
  busy = false,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { look?: keyof typeof LOOKS; busy?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      aria-busy={busy}
      className={buttonClass(
        look,
        cn("relative overflow-hidden", busy ? "disabled:cursor-progress" : IDLE[look], className),
      )}
    >
      {children}
      {busy && <span aria-hidden="true" className="running absolute inset-x-0 bottom-0 h-0.5" />}
    </button>
  );
}

/** Something failed: what, and the way out of it. */
export function Problem({ message, action, onAction }: { message: string; action?: string; onAction?: () => void }) {
  return (
    <div role="alert" className="unfold-in grid grid-rows-[1fr]">
      <div className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded bg-surface px-4 py-3 text-sm text-mark">
          <p className="min-w-0 wrap-anywhere">{message}</p>
          {action && (
            <button type="button" onClick={onAction} className="textlink font-medium">
              {action}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** A tick that draws itself when it appears. */
export function Tick({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={cn("size-4", className)}
      aria-hidden="true"
    >
      <path d="M3 8.6 6.4 12 13 4.4" pathLength={1} className="draw" />
    </svg>
  );
}

export function Confirm({
  open,
  title,
  detail,
  confirm,
  cancel,
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  detail: string;
  confirm: string;
  cancel: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="w-[min(27rem,calc(100vw-2.5rem))] slip text-ink"
    >
      <div className="p-6">
        <h2 id={titleId} className="font-display text-xl font-semibold wrap-anywhere">
          {title}
        </h2>
        <p className="mt-2 text-sm text-ink-muted">{detail}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button look="outline" onClick={onClose}>
            {cancel}
          </Button>
          <Button look="alert" busy={busy} onClick={onConfirm}>
            {confirm}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

/** Two or three choices with a thumb that travels to the chosen one. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  const index = options.findIndex((o) => o.value === value);
  return (
    <fieldset
      className="relative grid h-11 rounded border border-line-strong bg-ground/55 max-md:bg-ground/85 p-1 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <legend className="sr-only">{label}</legend>
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-[2px] bg-surface transition-[translate] duration-(--travel) ease-(--ease-travel)"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, translate: `${index * 100}% 0` }}
      />
      {options.map((option) => (
        <label
          key={option.value}
          className="relative grid cursor-pointer place-items-center whitespace-nowrap px-4 text-ink-muted max-md:px-3 transition-colors hover:text-ink has-checked:text-ink"
        >
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="absolute inset-0 cursor-pointer appearance-none outline-none"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

/** A result outside its range: which way, and by how much. An arrow and words, never a colour. */
export function Outside({ place, className }: { place: Standing; className?: string }) {
  const Arrow = place.side === "above" ? ArrowUp : place.side === "below" ? ArrowDown : null;
  return (
    <span className={cn("inline-flex items-start gap-0.5 align-top font-semibold", className)}>
      {Arrow && <Arrow strokeWidth={2.5} className="-ml-0.5 h-[1lh] w-3.5 shrink-0" aria-hidden="true" />}
      {place.words}
    </span>
  );
}

/** Says that a value is no longer what was read from the record, and what that was. */
export function Corrected({ from, children }: { from?: string | null; children?: React.ReactNode }) {
  if (!from) return null;
  return (
    <span className="block text-xs text-ink-muted">
      Corrected by you, first read as {from}.{children}
    </span>
  );
}
