"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowUp } from "lucide-react";
import { api, type ChatMessageRead, type Claim, type ProgressEvent } from "@/lib/api";
import { formatStamp } from "@/lib/dates";
import { buildPanels, openers } from "@/lib/readings";
import { toSteps } from "@/lib/stages";
import { messageOf, useLoad } from "@/lib/use-load";
import { Band, Body, DISCLAIMER } from "@/components/shell";
import { Steps } from "@/components/steps";
import { Button, Problem } from "@/components/ui";
import { Answer } from "./answer";

interface Turn {
  id: string;
  question: string;
  askedAt: string;
  answer: { content: string; claims: Claim[] } | null;
  error: string | null;
  /** Asked in this visit, so its answer arrives with the staining animation. */
  fresh: boolean;
}

const FAILED = "[error] "; // router_chat.py stores a failed turn as an assistant message with this prefix

const plainError = (detail: string) => detail.replace(/^ml pipeline failed: /, "");

function toTurns(messages: ChatMessageRead[]): Turn[] {
  const turns: Turn[] = [];
  for (const m of messages) {
    if (m.role === "user") {
      turns.push({ id: m.id, question: m.content, askedAt: m.created_at, answer: null, error: null, fresh: false });
      continue;
    }
    const turn = turns[turns.length - 1];
    if (!turn) continue;
    if (m.content.startsWith(FAILED)) turn.error = plainError(m.content.slice(FAILED.length));
    else turn.answer = { content: m.content, claims: m.claims ?? [] };
  }
  return turns;
}

/** Past turns, and questions this person's own records can answer. */
const load = async () => {
  const turns = toTurns(await api.chat.history());
  if (turns.length) return { turns, starters: [] };
  const [observations, documents] = await Promise.all([api.observations.list(), api.documents.list()]);
  return { turns, starters: openers(buildPanels(observations, documents)) };
};

export function Ask() {
  const { data, error, retry } = useLoad(load);
  const prefill = useSearchParams().get("q") ?? "";

  if (data) return <Conversation key={prefill} past={data.turns} starters={data.starters} prefill={prefill} />;
  return (
    <>
      <Band title="Ask" />
      <Body className="pt-8">{error && <Problem message={error} action="Try again" onAction={retry} />}</Body>
    </>
  );
}

function Conversation({ past, starters, prefill }: { past: Turn[]; starters: string[]; prefill: string }) {
  const [turns, setTurns] = useState(past);
  const [input, setInput] = useState(prefill);
  const [events, setEvents] = useState<ProgressEvent[]>([]);
  const [waiting, setWaiting] = useState<string | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const newest = useRef<HTMLElement>(null);
  const stream = useRef<AbortController | null>(null);

  // Open on the latest exchange, and stop reading the stream when the page is left (the backend still saves the answer).
  useLayoutEffect(() => {
    if (past.length) window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
    if (prefill) box.current?.focus({ preventScroll: true });
  }, [past, prefill]);
  useEffect(() => () => stream.current?.abort(), []);

  const update = (id: string, change: Partial<Turn>) =>
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...change } : t)));

  const ask = async (text: string, source: HTMLElement | null) => {
    const question = text.trim();
    if (!question || waiting) return;
    const id = `asked-${turns.length}`;
    const place = () => {
      setTurns((all) => [
        ...all,
        { id, question, askedAt: new Date().toISOString(), answer: null, error: null, fresh: true },
      ]);
      setInput("");
      setEvents([]);
      setWaiting(id);
    };

    if (source && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      source.style.viewTransitionName = "asked";
      const move = document.startViewTransition(() => {
        source.style.viewTransitionName = "";
        flushSync(place);
        const heading = newest.current?.querySelector("h2");
        if (heading) heading.style.viewTransitionName = "asked";
        newest.current?.scrollIntoView({ block: "start", behavior: "instant" });
      });
      move.finished.finally(() => {
        const heading = newest.current?.querySelector("h2");
        if (heading) heading.style.viewTransitionName = "";
      });
    } else {
      flushSync(place);
      newest.current?.scrollIntoView({ block: "start" });
    }

    const abort = new AbortController();
    stream.current = abort;
    try {
      const response = await api.chat.stream(question, (e) => setEvents((all) => [...all, e]), abort.signal);
      update(id, { answer: { content: response.answer, claims: response.claims } });
    } catch (err) {
      if (abort.signal.aborted) return;
      update(id, { error: plainError(messageOf(err)) });
    }
    setWaiting(null);
  };

  const steps = toSteps(events);

  return (
    <>
      <Band title="Ask" />
      <Body>
        <div className="flex flex-1 flex-col">
          {turns.length === 0 && (
            <div className="indent py-10 xl:pr-[19rem]">
              {starters.length > 0 ? (
                <ul>
                  {starters.map((q) => (
                    <li key={q} className="border-b border-line">
                      <button
                        type="button"
                        onClick={(e) => ask(q, e.currentTarget.firstElementChild as HTMLElement)}
                        className="group flex w-full items-center justify-between gap-4 py-4 text-left font-display text-xl font-medium md:text-2xl"
                      >
                        <span className="stain bg-[length:0%_0.34em] transition-[background-size] duration-(--travel) ease-(--ease-settle) group-hover:bg-[length:100%_0.34em]">
                          {q}
                        </span>
                        <ArrowUp
                          strokeWidth={1.75}
                          aria-hidden="true"
                          className="size-5 shrink-0 text-ink-muted transition-[translate,color] duration-(--settle) ease-(--ease-settle) group-hover:-translate-y-1 group-hover:text-ink"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-ink-muted">
                  <Link href="/documents" className="textlink text-ink">
                    Add a record
                  </Link>{" "}
                  to ask about your own results.
                </p>
              )}
            </div>
          )}

          {turns.map((turn, i) => {
            const last = i === turns.length - 1;
            return (
              <article
                key={turn.id}
                ref={last ? newest : undefined}
                className={`scroll-mt-0 border-t border-line py-9 first:border-0 md:scroll-mt-[3.9375rem] ${last && turn.fresh ? "min-h-[calc(100dvh-10.5rem)]" : ""}`}
              >
                <header className="spine mb-4 items-baseline gap-y-1">
                  <time dateTime={turn.askedAt} className="text-sm text-ink-muted">
                    {formatStamp(turn.askedAt)}
                  </time>
                  <h2 className="w-fit font-display text-2xl font-medium wrap-anywhere">{turn.question}</h2>
                </header>
                {turn.answer ? (
                  <Answer content={turn.answer.content} claims={turn.answer.claims} fresh={turn.fresh} />
                ) : turn.id === waiting ? (
                  <div className="indent">
                    <Steps steps={steps.length ? steps : [{ stage: "connect", label: "Sending your question" }]} />
                  </div>
                ) : (
                  <div className="indent xl:pr-[19rem]">
                    <Problem
                      message={turn.error ? `This couldn't be answered. ${turn.error}` : "This was never answered."}
                      action={waiting ? undefined : "Ask again"}
                      onAction={() => ask(turn.question, null)}
                    />
                  </div>
                )}
              </article>
            );
          })}

          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-5 mt-auto bg-ground px-5 pb-3 pt-2 indent md:bottom-0 md:mx-0 md:pr-0 md:pb-4 xl:pr-[19rem]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input, box.current);
              }}
              className="flex items-end gap-2 rounded border border-line-strong bg-surface p-1.5 pl-4 transition-colors focus-within:border-ink"
            >
              <label htmlFor="question" className="sr-only">
                Your question
              </label>
              <textarea
                id="question"
                ref={box}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }}
                placeholder="Ask about your results"
                className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent py-2 outline-none placeholder:text-ink-muted"
              />
              <Button type="submit" busy={waiting !== null} disabled={!input.trim()} className="group h-10 px-4">
                Ask
                <ArrowUp
                  strokeWidth={2}
                  aria-hidden="true"
                  className="size-4 transition-[translate] duration-(--settle) ease-(--ease-settle) group-enabled:group-hover:-translate-y-0.5"
                />
              </Button>
            </form>
            <p className="mt-2 text-xs text-ink-muted">{DISCLAIMER}</p>
          </div>
        </div>
      </Body>
    </>
  );
}
