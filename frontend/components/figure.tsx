import NumberFlow, { NumberFlowGroup, type Format } from "@number-flow/react";
import { capital, type Reading } from "@/lib/readings";

const TIMING = { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

/** The digits of a value as printed, ready to roll. Null when it isn't plainly a number, or would print differently. */
function digits(value: string): { numbers: number[]; format: Format } | null {
  const halves = value.split("/");
  const numbers = halves.map((h) => Number(h.replace(/,/g, "")));
  if (!numbers.every(Number.isFinite) || numbers.length > 2) return null;
  const places = halves[0].split(".")[1]?.length ?? 0;
  const format: Format = {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
    useGrouping: value.includes(","),
  };
  const same = numbers.map((n) => n.toLocaleString("en-US", format)).join("/") === value;
  return same ? { numbers, format } : null;
}

/** A result. When the crosshair moves to another date, only the digits that differ roll, up or down with the value. */
export function Figure({ reading, unit }: { reading: Reading; unit: string }) {
  const rolling = digits(reading.value);
  return (
    <span className="block font-display text-2xl font-medium lg:text-[2.125rem]">
      {rolling ? (
        <NumberFlowGroup>
          {rolling.numbers.map((n, i) => (
            <span key={i}>
              {i > 0 && "/"}
              <NumberFlow
                value={n}
                // The room it keeps above and below for digits on their way must not make the row taller.
                className="-my-[0.25em]"
                locales="en-US"
                format={rolling.format}
                transformTiming={TIMING}
                spinTiming={TIMING}
                opacityTiming={{ duration: 200, easing: "ease-out" }}
              />
            </span>
          ))}
        </NumberFlowGroup>
      ) : (
        capital(reading.value)
      )}
      {unit && <span className="ml-1.5 font-sans text-sm font-normal text-ink-muted">{unit}</span>}
    </span>
  );
}
