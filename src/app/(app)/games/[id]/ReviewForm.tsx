"use client";

import { useState, useTransition } from "react";
import { saveReview } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

/** Відгук: згорнутий рядок із початком тексту; розгортається в поле, «Зберегти» активна лише за змін. */
export function ReviewForm({ gameId, initial }: { gameId: string; initial: string }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = text !== saved;

  return (
    <details className="group rounded-card border border-line bg-surface">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2">
        <span className="min-w-0">
          <span className="block font-semibold">{uk.game.review}</span>
          <span className="line-clamp-1 text-sm text-muted">{saved.trim() ? saved : uk.game.reviewEmpty}</span>
        </span>
        <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
      </summary>
      <form
        className="flex flex-col gap-2 border-t border-line p-4"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          start(async () => {
            const res = await saveReview(gameId, text);
            if (res?.error) setMsg({ ok: false, text: res.error });
            else {
              setSaved(text);
              setMsg({ ok: true, text: uk.game.reviewSaved });
            }
          });
        }}
      >
        <textarea aria-label={uk.game.review} rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={uk.game.reviewPlaceholder} maxLength={10000} className="field" />
        <div className="flex items-center gap-3">
          <button className="btn" disabled={pending || !dirty} aria-busy={pending}>{uk.game.reviewSave}</button>
          {msg && <p role={msg.ok ? "status" : "alert"} className={`anim-fade ${msg.ok ? "text-success" : "text-danger"}`}>{msg.ok ? "✓ " : ""}{msg.text}</p>}
        </div>
      </form>
    </details>
  );
}
