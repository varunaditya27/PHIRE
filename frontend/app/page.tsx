import type { Metadata } from "next";
import { Timeline } from "@/components/timeline/timeline";

export const metadata: Metadata = { title: { absolute: "Timeline, PHIRE" } };

export default function Page() {
  return <Timeline />;
}
