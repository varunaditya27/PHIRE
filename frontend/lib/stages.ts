// The backend reports each pipeline stage as it starts. These are the words the person waiting reads.

import type { ProgressEvent } from "@/lib/api";

const LABELS: Record<string, string> = {
  start: "Reading your question",
  queued: "Waiting to start",
  gpu_wait: "Waiting for another task to finish",
  gpu: "Loading the model",
  graph: "Reading your records",
  retrieve: "Searching references",
  generate: "Writing a draft",
  extract: "Splitting the draft into statements",
  verify: "Checking each statement",
  index: "Making it searchable",
};

export interface Step {
  stage: string;
  label: string;
}

/** One entry per stage, in order. Repeats of a stage (one `verify` per statement) update it in place. */
export function toSteps(events: ProgressEvent[], overrides: Record<string, string> = {}): Step[] {
  const steps: Step[] = [];
  for (const { stage, message } of events) {
    const nth = /(\d+) of (\d+)/.exec(message);
    const label =
      stage === "verify" && nth
        ? `Checking statement ${nth[1]} of ${nth[2]}`
        : (overrides[stage] ?? LABELS[stage] ?? message);
    const existing = steps.find((s) => s.stage === stage);
    if (existing) existing.label = label;
    else steps.push({ stage, label });
  }
  return steps;
}

/** In a document's run, "extract" is the vision model reading the page and "graph" is writing to the timeline. */
export const DOCUMENT_STAGES = { extract: "Reading the document", graph: "Adding it to your timeline" };
