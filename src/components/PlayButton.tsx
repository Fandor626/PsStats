"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startTimer } from "@/features/sessions/timer-actions";
import { uk } from "@/i18n/uk";

/** «Продовжити»: запускає таймер для проходження. Заблокована, поки інший таймер іде. */
export function PlayButton({ playthroughId, disabled, variant = "icon" }: { playthroughId: string; disabled?: boolean; variant?: "icon" | "full" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <>
      <button
        type="button"
        disabled={disabled || pending}
        aria-busy={variant === "full" ? pending : undefined}
        title={disabled ? uk.timer.busy : uk.timer.play}
        aria-label={uk.timer.play}
        onClick={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const r = await startTimer(playthroughId);
            if ("error" in r) setError(r.error);
            else router.refresh();
          });
        }}
        className={
          variant === "icon"
            ? "flex size-11 items-center justify-center rounded-full bg-accent-strong text-lg text-white shadow-lg disabled:opacity-50"
            : "btn btn-primary flex-1"
        }
      >
        <span aria-hidden="true">▶</span>
        {variant === "full" && <span>{uk.timer.start}</span>}
      </button>
      {error && <span role="alert" className="text-sm text-danger">{error}</span>}
    </>
  );
}
