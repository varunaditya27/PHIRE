// The mark is a "p": the stem is the mark every record leaves on the time axis, the bowl a cell.
// Drawn here so its nucleus can move; the standalone files are in public/brand/, the rules in docs/BRAND.md.

import { useId } from "react";
import { cn } from "@/lib/utils";

const BODY =
  "M3.6 1.6H8.4V6C10.8 3.2 14.5 1.7 18.5 1.6 25.2 1.4 29.8 6.3 29.6 12.8 29.4 19.5 24.5 24.2 17.8 24 13.9 23.9 10.6 22.3 8.4 19.6V30.4H3.6Z";

const LETTERS =
  "M8.13 -6.71Q7.67 -6.71 6.77 -6.77Q5.87 -6.83 5.01 -7V-9.37Q6.06 -9.25 6.84 -9.21Q7.62 -9.16 8.4 -9.16Q10.05 -9.16 11.13 -9.61Q12.21 -10.05 12.73 -10.95Q13.26 -11.85 13.26 -13.15Q13.26 -15.19 11.97 -16.27Q10.69 -17.34 8.53 -17.34H6.16V0H3.01V-19.74H9.06Q11.29 -19.74 12.96 -19.04Q14.64 -18.33 15.59 -17.02Q16.53 -15.71 16.53 -13.88Q16.53 -12.42 15.92 -11.13Q15.31 -9.84 14.2 -8.84Q13.09 -7.85 11.55 -7.28Q10 -6.71 8.13 -6.71ZM35.9 0V-19.74H39.1V0ZM22.18 0V-19.74H25.4V0ZM23.18 -8.75V-11.32H38.11V-8.75ZM46.65 0V-19.74H49.98V0ZM57.51 0V-19.74H63.2Q65.37 -19.74 66.96 -19.12Q68.55 -18.5 69.41 -17.36Q70.28 -16.23 70.28 -14.65Q70.28 -13.35 69.69 -12.17Q69.09 -10.99 68.07 -10.08Q67.06 -9.17 65.75 -8.64Q64.45 -8.11 63.02 -8.11H58.68V-10.3H63.42Q64.41 -10.3 65.22 -10.82Q66.04 -11.34 66.54 -12.22Q67.04 -13.09 67.04 -14.1Q67.04 -15.6 65.98 -16.49Q64.91 -17.39 62.92 -17.39H60.62V0ZM72.42 0.31Q71.18 0.31 70.24 -0.05Q69.29 -0.4 68.48 -1.19Q67.66 -1.98 66.75 -3.31L63.02 -8.86L65.55 -9.75L69.8 -4.41Q70.61 -3.42 71.24 -2.88Q71.88 -2.33 72.44 -2.14Q73 -1.95 73.52 -1.95Q73.74 -1.95 74.1 -1.98Q74.46 -2.01 74.79 -2.13L75.47 -0.3Q74.59 0.04 73.85 0.17Q73.12 0.31 72.42 0.31ZM92.02 0H79.24V-19.74H91.03V-17.19H82.34V-2.55H92.02ZM80.24 -8.77V-11.24H89.89V-8.77Z";

/** The mark at work: its nucleus drifts while a step runs. */
export function WorkingMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d={BODY} className="fill-mark" />
      <circle cx="20.1" cy="11.9" r="5.5" className="drift fill-ground" />
    </svg>
  );
}

/** Mark and name. Inside a `group`, hovering sends the nucleus once around its cell. */
export function Lockup({ className }: { className?: string }) {
  const cell = useId();
  return (
    <svg viewBox="3.6 0 130.2 32" role="img" aria-label="PHIRE" className={cn("overflow-visible", className)}>
      {/* The nucleus is a hole, so whatever the mark lies on shows through it. */}
      <mask id={cell} maskUnits="userSpaceOnUse" x="0" y="0" width="34" height="32">
        <rect width="34" height="32" fill="#fff" />
        <circle cx="20.1" cy="11.9" r="5.5" fill="#000" className="orbit" />
      </mask>
      <path d={BODY} mask={`url(#${cell})`} className="fill-mark" />
      <path d={LETTERS} transform="translate(40 25.87)" className="fill-ink" />
    </svg>
  );
}
