"use client";

import { useRouter } from "next/navigation";

/** «Назад» повертає туди, звідки прийшов користувач; без історії веде на fallback. */
export function BackLink({ fallback, children }: { fallback: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="self-start text-accent"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
    >
      ← {children}
    </button>
  );
}
