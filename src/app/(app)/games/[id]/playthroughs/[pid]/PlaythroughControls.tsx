"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { savePlaythroughNote, setPlaythroughStatus, setPrimaryPlaythrough } from "@/features/playthroughs/actions";
import type { PlaythroughStatus } from "@/features/games/types";
import { uk } from "@/i18n/uk";

const STATUSES: PlaythroughStatus[] = ["in_progress", "completed", "abandoned"];

export function PlaythroughControls(props: {
  gameId: string;
  playthroughId: string;
  status: PlaythroughStatus;
  explicitPrimary: boolean; // це проходження вибране основним явно
  effectivePrimary: boolean; // воно основне (явно або за правилом)
  note: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(props.status);
  const [note, setNote] = useState(props.note);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function run(fn: () => Promise<{ error: string } | { ok: true }>, okText?: string) {
    setMsg(null);
    start(async () => {
      try {
        const r = await fn();
        if ("error" in r) setMsg({ ok: false, text: r.error });
        else {
          if (okText) setMsg({ ok: true, text: okText });
          router.refresh();
        }
      } catch {
        setMsg({ ok: false, text: uk.session.needOnline });
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="label">{uk.playthrough.status}</span>
        <div className="flex gap-1 rounded-field bg-surface p-1" role="group" aria-label={uk.playthrough.status}>
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              disabled={pending}
              aria-pressed={status === s}
              onClick={() => {
                const prev = status;
                setStatus(s);
                run(async () => {
                  const r = await setPlaythroughStatus(props.playthroughId, s);
                  if ("error" in r) setStatus(prev);
                  return r;
                });
              }}
              className={`min-h-11 flex-1 rounded-field px-2 text-sm font-semibold ${status === s ? "bg-accent text-white" : "text-muted"}`}
            >
              {uk.library.status[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col items-start gap-2">
        {props.effectivePrimary && <p className="font-semibold text-star">★ {uk.playthrough.primaryNow}</p>}
        {!props.explicitPrimary && (
          <button className="btn" disabled={pending} onClick={() => run(() => setPrimaryPlaythrough(props.gameId, props.playthroughId))}>
            {uk.playthrough.makePrimary}
          </button>
        )}
        {props.explicitPrimary && (
          <button className="btn" disabled={pending} onClick={() => run(() => setPrimaryPlaythrough(props.gameId, null))}>
            {uk.playthrough.resetPrimary}
          </button>
        )}
      </div>

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => savePlaythroughNote(props.playthroughId, note), uk.playthrough.noteSaved);
        }}
      >
        <label className="label" htmlFor="pt-note">{uk.playthrough.note}</label>
        <textarea id="pt-note" rows={4} maxLength={5000} className="field" value={note} placeholder={uk.playthrough.notePlaceholder} onChange={(e) => setNote(e.target.value)} />
        <button className="btn self-start" disabled={pending}>{uk.playthrough.noteSave}</button>
      </form>

      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
    </div>
  );
}
