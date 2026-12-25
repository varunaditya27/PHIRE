// Plain words for the verifier's verdicts, shared by Ask and Evidence, and the split of an answer into the
// sentences its claims came from.

import type { Claim } from "@/lib/api";

export const ABSTENTION_THRESHOLD = 0.4; // ml/chains/qa_chain.py keeps claims at or above this

export const isKept = (c: Claim) =>
  (c.status === "SUPPORTED" || c.status === "DERIVED") && (c.confidence ?? 0) >= ABSTENTION_THRESHOLD;

const fromReference = (c: Claim) => !c.source_filenames?.length && c.source_url !== null;

export function verdict(c: Claim): string {
  switch (c.status) {
    case "SUPPORTED":
      return fromReference(c) ? "Found in a reference" : "Found in your records";
    case "DERIVED":
      return "Worked out from your records";
    case "CONFLICTING":
      return fromReference(c) ? "Conflicts with a reference" : "Conflicts with your records";
    case "UNSUPPORTED":
      return "No evidence found";
    default:
      return "Not enough evidence";
  }
}

/**
 * How well a source backs a claim, or fits a search. The score behind it blends several signals (ml/claims/confidence.py)
 * and is not a probability, so it is never shown as a percentage: "94%" would be read as "94% likely to be true".
 */
export const strength = (score: number) => (score >= 0.75 ? "Strong" : score >= ABSTENTION_THRESHOLD ? "Fair" : "Weak");

export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

export type Segment = { text: string; claim: Claim | null; n: number };

/** The answer is its kept claims joined as sentences, so each claim can be found again and numbered in place. */
export function segmentAnswer(content: string, claims: Claim[]): { segments: Segment[]; cited: Claim[] } {
  const segments: Segment[] = [];
  const cited: Claim[] = [];
  let cursor = 0;
  for (const claim of claims.filter(isKept)) {
    const core = claim.statement.trim().replace(/[.!?]+$/, "");
    const at = core ? content.indexOf(core, cursor) : -1;
    if (at < 0) continue;
    if (content.slice(cursor, at).trim()) segments.push({ text: content.slice(cursor, at).trim(), claim: null, n: 0 });
    let end = at + core.length;
    while (/[.!?]/.test(content[end] ?? "")) end += 1;
    cited.push(claim);
    segments.push({ text: content.slice(at, end), claim, n: cited.length });
    cursor = end;
  }
  if (content.slice(cursor).trim()) segments.push({ text: content.slice(cursor).trim(), claim: null, n: 0 });
  return { segments, cited };
}
