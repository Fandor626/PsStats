"use client";

import { uk } from "@/i18n/uk";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex flex-col items-start gap-4 pt-8">
      <h1 className="text-[28px] font-bold">{uk.errors.generic}</h1>
      <p className="text-muted">{uk.errors.tryAgain}</p>
      <button className="btn btn-primary" onClick={reset}>{uk.errors.retry}</button>
    </main>
  );
}
