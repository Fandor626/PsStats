"use client";

import { useState, useTransition } from "react";
import { saveReview } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

export function ReviewForm({ gameId, initial }: { gameId: string; initial: string }) {
  const [text, setText] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const res = await saveReview(gameId, text);
          setMsg(res?.error ? { ok: false, text: res.error } : { ok: true, text: uk.game.reviewSaved });
        });
      }}
    >
      <label className="label" htmlFor="review">{uk.game.review}</label>
      <textarea id="review" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={uk.game.reviewPlaceholder} maxLength={10000} className="field" />
      <button className="btn self-start" disabled={pending}>{uk.game.reviewSave}</button>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
    </form>
  );
}
