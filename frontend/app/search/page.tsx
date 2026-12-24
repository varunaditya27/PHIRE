import type { Metadata } from "next";
import { Evidence } from "@/components/evidence/evidence";

export const metadata: Metadata = { title: "Evidence" };

export default function Page() {
  return <Evidence />;
}
