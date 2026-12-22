"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deletePlaythrough, savePlaythroughNote, setCompletedDate, setPlaythroughPlatform, setPlaythroughStatus, setPrimaryPlaythrough } from "@/features/playthroughs/actions";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EditableCard, EditDialog, PencilIcon } from "@/components/Editable";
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
  platform: Platform;
  completedDay: string | null;
  today: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(props.status);
  const [platform, setPlatform] = useState(props.platform);
  const [doneDay, setDoneDay] = useState(props.completedDay ?? props.today);
  const [dateOpen, setDateOpen] = useState(false);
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
        <>
          <div
            role="button"
            tabIndex={0}
            onClick={() => setDateOpen(true)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDateOpen(true); } }}
            aria-label={`${uk.editDialog.edit}: ${uk.playthrough.completedOn}`}
            className="press flex cursor-pointer items-start justify-between gap-3 rounded-card border border-line bg-surface p-4 hover:bg-surface-2"
          >
            <span>
              <span className="block text-sm text-muted">{uk.playthrough.completedOn}</span>
              <span className="mt-0.5 block">{doneDay.split("-").reverse().join(".")}</span>
            </span>
            <span className="mt-0.5 text-muted" aria-hidden="true"><PencilIcon /></span>
          </div>
          {dateOpen && (
            <EditDialog
              title={uk.playthrough.completedOn}
              onClose={() => setDateOpen(false)}
              onSave={async () => {
                const r = await setCompletedDate(props.playthroughId, doneDay);
                if ("error" in r) return r.error;
                router.refresh();
              }}
            >
              <div>
                <label className="label" htmlFor="pt-done">{uk.playthrough.completedOn}</label>
                <input id="pt-done" data-autofocus type="date" className="field" max={props.today} value={doneDay} onChange={(e) => setDoneDay(e.target.value)} required />
                <p className="mt-1 text-sm text-muted">{uk.playthrough.completedHint}</p>
              </div>
            </EditDialog>
          )}
        </>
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

      <EditableCard
        label={uk.playthrough.note}
        value={props.note}
        emptyText={uk.playthrough.notePlaceholder}
        multiline
        rows={5}
        maxLength={5000}
        placeholder={uk.playthrough.notePlaceholder}
        onSave={async (v) => {
          const r = await savePlaythroughNote(props.playthroughId, v);
          if ("error" in r) return r.error;
        }}
      />

      <div className="border-t border-line pt-4">
        <button type="button" className="btn self-start text-danger" onClick={() => setConfirmDelete(true)}>{uk.playthrough.delete}</button>
      </div>
      {confirmDelete && (
        <ConfirmDialog
          title={uk.confirm.deletePlaythrough}
          text={uk.confirm.deletePlaythroughText}
          confirmLabel={uk.confirm.delete}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            const r = await deletePlaythrough(props.playthroughId);
            if ("error" in r) return r.error;
            router.push(`/games/${props.gameId}`);
          }}
        />
      )}

      {msg && <p role={msg.ok ? "status" : "alert"} className={`${msg.ok ? "anim-fade text-success" : "anim-shake text-danger"}`}>{msg.ok ? "✓ " : ""}{msg.text}</p>}
    </div>
  );
}
