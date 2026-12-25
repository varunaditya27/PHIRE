import type { ObservationRead } from "@/lib/api";
import { againstRange, contentsOf } from "@/lib/readings";

/** A record at a glance, like a contact print: one dot per result, set against its own printed range. */
export function Contact({ facts }: { facts: ObservationRead[] }) {
  const places = contentsOf(facts)
    .map(againstRange)
    .filter((p) => p !== null);
  if (!places.length) return null;
  return (
    <div role="img" aria-label="Its results against their printed ranges" className="print relative h-11">
      <div className="strip absolute inset-0" />
      <div className="absolute inset-x-5 inset-y-1.5">
        <div className="absolute -inset-x-1 inset-y-[28%] border-y border-stain-edge/70 bg-stain-soft/45" />
        {places.map((place, i) => (
          <span
            key={i}
            className="absolute size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink"
            style={{ left: `${((i + 0.5) / places.length) * 100}%`, top: `${72 - 44 * place}%` }}
          />
        ))}
      </div>
    </div>
  );
}
