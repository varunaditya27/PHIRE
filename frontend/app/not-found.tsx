"use client";

import Link from "next/link";
import { Band, Body } from "@/components/shell";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <Band title="No such page" />
      <Body className="items-start pt-10">
        <Link href="/" className={buttonClass("solid")}>
          Go to your timeline
        </Link>
      </Body>
    </>
  );
}
