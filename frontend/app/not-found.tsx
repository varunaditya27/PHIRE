"use client";

import Link from "next/link";
import { Band } from "@/components/shell";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <Band title="No such page">
      <Link href="/" className={buttonClass("solid")}>
        Go to your timeline
      </Link>
    </Band>
  );
}
