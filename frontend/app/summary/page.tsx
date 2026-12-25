import type { Metadata } from "next";
import { SummaryPage } from "@/components/summary/summary";

export const metadata: Metadata = { title: "Summary" };

export default function Page() {
  return <SummaryPage />;
}
