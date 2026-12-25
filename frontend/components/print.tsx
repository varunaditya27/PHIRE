import { cn } from "@/lib/utils";

/** Vessel trees grown by algorithm and rendered as photograms (see docs/BRAND.md). One belongs to each page. */
export type Plate = "heart" | "lungs" | "kidney" | "eye";

const image = (plate: Plate) => ({ backgroundImage: `url("/print/${plate}.webp")` });

/** The print behind the top of a page: its plate near the light, and the same one again, lifted off the paper, far from it. */
export function Exposure({ plate, className }: { plate: Plate; className?: string }) {
  // Each plate is hung so that its best part is what the page shows.
  const top = { heart: "md:-top-[13.5vw]", lungs: "md:-top-[5vw]", kidney: "md:-top-[8vw]", eye: "md:-top-[10vw]" }[
    plate
  ];
  // The kidney's artery comes in from the side; turned round, it comes from outside the page instead of across the controls.
  const turned = plate === "kidney";
  return (
    <div aria-hidden="true" className={cn("exposure pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="absolute inset-0 mask-b-from-65% mask-b-to-100%">
        <span
          style={image(plate)}
          className={cn(
            "plate -bottom-64 -left-44 w-[30rem] opacity-30 blur-[5px] max-md:hidden",
            !turned && "-scale-x-100",
          )}
        />
        <span
          style={image(plate)}
          className={cn(
            "plate -right-36 -top-16 w-[20rem] opacity-40 md:-right-[13vw] xl:-right-[11vw] md:w-[34vw] xl:w-[min(39vw,40rem)] md:opacity-90",
            top,
            turned && "-scale-x-100 md:-right-[16vw] xl:-right-[16vw]",
          )}
        />
      </div>
    </div>
  );
}

/** One specimen filling the page, for the two moments that are nothing but the print. */
export function FullPlate({ plate }: { plate: Plate }) {
  return (
    <div aria-hidden="true" className="exposure absolute inset-0 overflow-hidden">
      <span
        style={image(plate)}
        className="plate -left-[45vmin] bottom-[-30vmin] w-[95vmin] -scale-x-100 opacity-25 blur-[7px]"
      />
      <span
        style={image(plate)}
        className="plate -right-[42vw] top-[2vh] w-[142vw] md:right-[-4vmin] md:top-[-6vmin] md:w-[116vmin]"
      />
    </div>
  );
}
