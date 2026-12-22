"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deletePlaythrough, renamePlaythrough, savePlaythroughNote, setCompletedDate, setPlaythroughPlatform, setPlaythroughStatus, setPrimaryPlaythrough } from "@/features/playthroughs/actions";
import { PLATFORMS, type Platform, type PlaythroughStatus } from "@/features/games/types";
import { uk } from "@/i18n/uk";

const STATUSES: PlaythroughStatus[] = ["in_progress", "completed", "abandoned"];

export function PlaythroughControls(props: {
  gameId: string;
  playthroughId: string;
  status: PlaythroughStatus;
  explicitPrimary: boolean; // це проходження вибране основним явно
  effectivePrimary: boolean; // воно основне (явно або за правилом)
  note: string;
  name: string;
  platform: Platform;
  completedDay: string | null;
  today: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(props.status);
  const [note, setNote] = useState(props.note);
  const [name, setName] = useState(props.name);
  const [platform, setPlatform] = useState(props.platform);
  const [doneDay, setDoneDay] = useState(props.completedDay ?? props.today);
  const [confirmDelete, setConfirmDelete] = useState(false);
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
        <label className="label" htmlFor="pt-platform">{uk.platform.label}</label>
        <select
          id="pt-platform"
          className="field"
          value={platform}
          disabled={pending}
          onChange={(e) => {
            const prev = platform;
            const next = e.target.value as Platform;
            setPlatform(next);
            run(async () => {
              const r = await setPlaythroughPlatform(props.playthroughId, next);
              if ("error" in r) setPlatform(prev);
              return r;
            });
          }}
        >
          {PLATFORMS.map((p) => <option key={p} value={p}>{uk.platform[p]}</option>)}
        </select>
      </div>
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
              className={`min-h-11 flex-1 rounded-field px-2 text-sm font-semibold ${status === s ? "bg-accent-strong text-white" : "text-muted"}`}
            >
              {uk.library.status[s]}
            </button>
          ))}
        </div>
      </div>

      {status === "completed" && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => setCompletedDate(props.playthroughId, doneDay), uk.playthrough.saved);
          }}
        >
          <label className="label" htmlFor="pt-done">{uk.playthrough.completedOn}</label>
          <div className="flex flex-wrap items-center gap-2">
            <input id="pt-done" type="date" className="field w-auto" max={props.today} value={doneDay} onChange={(e) => setDoneDay(e.target.value)} required />
            <button className="btn" disabled={pending}>{uk.playthrough.noteSave}</button>
          </div>
          <p className="text-sm text-muted">{uk.playthrough.completedHint}</p>
        </form>
      )}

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

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => renamePlaythrough(props.playthroughId, name), uk.playthrough.saved);
        }}
      >
        <label className="label" htmlFor="pt-name">{uk.playthrough.name}</label>
        <input id="pt-name" maxLength={60} className="field" value={name} placeholder={uk.playthrough.namePlaceholder} onChange={(e) => setName(e.target.value)} />
        <button className="btn self-start" disabled={pending}>{uk.playthrough.rename}</button>
      </form>

      <div className="flex flex-col gap-2 border-t border-surface-2 pt-4">
        {!confirmDelete ? (
          <button type="button" className="btn self-start text-danger" onClick={() => setConfirmDelete(true)}>{uk.playthrough.delete}</button>
        ) : (
          <>
            <p role="alert" className="text-danger">{uk.playthrough.confirmDelete}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn bg-danger-strong text-white"
                disabled={pending}
                onClick={() => {
                  setMsg(null);
                  start(async () => {
                    const r = await deletePlaythrough(props.playthroughId);
                    if ("error" in r) setMsg({ ok: false, text: r.error });
                    else router.push(`/games/${props.gameId}`);
                  });
                }}
              >
                {uk.playthrough.confirmYes}
              </button>
              <button type="button" className="btn" onClick={() => setConfirmDelete(false)}>{uk.game.cancel}</button>
            </div>
          </>
        )}
      </div>

      {msg && <p role={msg.ok ? "status" : "alert"} className={`${msg.ok ? "anim-fade text-success" : "anim-shake text-danger"}`}>{msg.ok ? "✓ " : ""}{msg.text}</p>}
    </div>
  );
}
