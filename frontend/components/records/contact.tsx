import type { ObservationRead } from "@/lib/api";
import { againstRange, contentsOf } from "@/lib/readings";

/**
 * A record at a glance, like a contact print: one dot per result, set against its own printed range.
 * In the list it is only pencilled on the paper; it prints when the record is reached for or open.
 */
export function Contact({ facts }: { facts: ObservationRead[] }) {
  const places = contentsOf(facts)
    .map(againstRange)
    .filter((p) => p !== null);
  if (!places.length) return null;
  return (
    <div role="img" aria-label="Its results against their printed ranges" className="relative h-10">
      <div className="print absolute inset-0 opacity-0 transition-opacity duration-(--travel) group-hover/record:opacity-100 group-data-[open=true]/record:opacity-100">
        <div className="strip absolute inset-0" />
      </div>
      <div className="absolute inset-x-5 inset-y-1">
        <div className="absolute -inset-x-1 inset-y-[28%] border-y border-stain-edge/50 bg-stain-soft/35 dark:bg-stain-soft/60" />
        {places.map((place, i) => (
          <span
            key={i}
            className="absolute size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-muted transition-colors duration-(--travel) group-hover/record:bg-[#edf6fa] group-data-[open=true]/record:bg-[#edf6fa]"
            style={{ left: `${((i + 0.5) / places.length) * 100}%`, top: `${72 - 44 * place}%` }}
          />
        ))}
      </div>
    </div>
  );
}
