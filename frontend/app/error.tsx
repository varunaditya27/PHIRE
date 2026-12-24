"use client";

import { Band, Body } from "@/components/shell";
import { Problem } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <>
      <Band title="This page stopped working" />
      <Body className="pt-8">
        <Problem message={error.message} action="Try again" onAction={retry} />
      </Body>
    </>
  );
}
