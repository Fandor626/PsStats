"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDuration, formatLocal } from "@/domain/time";
import Link from "next/link";
import { createPlaythrough, setPlaythroughStatus, setPrimaryPlaythrough } from "@/features/playthroughs/actions";
import { PlayButton } from "@/components/PlayButton";
import { deleteSession } from "@/features/sessions/actions";
import type { PlaythroughStatus, Session } from "@/features/games/types";
import { uk } from "@/i18n/uk";
import { SessionSheet, type SheetInitial } from "./SessionSheet";

export type PanelPlaythrough = { id: string; label: string; status: PlaythroughStatus; totalSeconds: number };

type Toast = { text: string; action?: { label: string; run: () => void } };

export function SessionsPanel({
  gameId,
  playthroughs,
  sessions,
  primaryId = null,
  hasExplicitPrimary = false,
  mode = "game",
  autoOpen = false,
  timerRunning = false,
}: {
  gameId: string;
  playthroughs: PanelPlaythrough[];
  sessions: Session[];
  primaryId?: string | null;
  hasExplicitPrimary?: boolean;
  mode?: "game" | "playthrough";
  autoOpen?: boolean;
  timerRunning?: boolean;
}) {
  const router = useRouter();
  const [sheet, setSheet] = useState<{ initial?: SheetInitial } | null>(autoOpen ? {} : null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<Toast | null>(null);
  const pendingDelete = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const defaultPlaythrough =
    [...playthroughs].reverse().find((p) => p.status === "in_progress") ?? playthroughs[playthroughs.length - 1];

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  function flash(text: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  function unhide(id: string) {
    setHidden((h) => {
      const n = new Set(h);
      n.delete(id);
      return n;
    });
  }

  function flushPending() {
    const p = pendingDelete.current;
    if (!p) return;
    clearTimeout(p.timer);
    pendingDelete.current = null;
    void deleteSession(p.id).then(() => router.refresh());
  }

  // Видалення з відміною протягом 5 с: сесію ховаємо одразу, а з бази прибираємо після таймера.
  function requestDelete(id: string) {
    flushPending();
    setSheet(null);
    setHidden((h) => new Set(h).add(id));
    if (toastTimer.current) clearTimeout(toastTimer.current);
    const timer = setTimeout(async () => {
      pendingDelete.current = null;
      setToast(null);
      await deleteSession(id);
      router.refresh();
    }, 5000);
    pendingDelete.current = { id, timer };
    setToast({
      text: uk.session.deleted,
      action: {
        label: uk.session.undo,
        run: () => {
          clearTimeout(timer);
          pendingDelete.current = null;
          unhide(id);
          setToast(null);
        },
      },
    });
  }

  async function changeStatus(ptId: string, status: "completed" | "abandoned") {
    const r = await setPlaythroughStatus(ptId, status);
    if ("error" in r) return flash(r.error);
    router.refresh();
    // UJ-4: якщо основного ще не обрано явно, запропонувати зробити цю гру основною.
    if (status === "completed" && !hasExplicitPrimary) {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({
        text: uk.playthrough.primaryAsk,
        action: {
          label: uk.playthrough.makePrimary,
          run: async () => {
            setToast(null);
            await setPrimaryPlaythrough(gameId, ptId);
            router.refresh();
          },
        },
      });
      toastTimer.current = setTimeout(() => setToast(null), 8000);
    }
  }

  async function addPlaythrough() {
    const r = await createPlaythrough(gameId);
    if ("error" in r) return flash(r.error);
    flash(uk.playthrough.created);
    router.refresh();
  }

  const sheetPlaythroughs = playthroughs.map((p) => ({ id: p.id, label: p.label }));

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => setSheet({})} disabled={playthroughs.length === 0}>
          + {uk.session.add}
        </button>
        {defaultPlaythrough && <PlayButton playthroughId={defaultPlaythrough.id} disabled={timerRunning} variant="full" />}
        {mode === "game" && (
          <button className="btn" onClick={addPlaythrough}>{uk.playthrough.new}</button>
        )}
      </div>

      {playthroughs.map((p) => {
        const list = sessions.filter((s) => s.playthrough_id === p.id && !hidden.has(s.id));
        return (
          <details key={p.id} open className="rounded-card bg-surface">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 p-3">
              <span className="font-semibold">
                {p.label}
                {p.id === primaryId && <span className="ml-2 text-sm text-star" title={uk.playthrough.primaryNow}>★ {uk.playthrough.primaryNow}</span>}
              </span>
              <span className="num text-sm text-muted">
                {uk.library.status[p.status]} · {formatDuration(p.totalSeconds)} · {uk.session.sessionsCount(list.length)}
              </span>
            </summary>
            {mode === "game" && (
              <div className="flex flex-wrap gap-2 px-3 pb-3">
                {p.status === "in_progress" && (
                  <>
                    <button className="btn min-h-11 text-sm text-success" onClick={() => changeStatus(p.id, "completed")}>{uk.playthrough.markCompleted}</button>
                    <button className="btn min-h-11 text-sm" onClick={() => changeStatus(p.id, "abandoned")}>{uk.playthrough.markAbandoned}</button>
                  </>
                )}
                <Link className="btn min-h-11 text-sm text-accent" href={`/games/${gameId}/playthroughs/${p.id}`}>{uk.playthrough.open} ›</Link>
              </div>
            )}
            {list.length === 0 ? (
              <p className="px-3 pb-3 text-muted">{uk.session.noSessions}</p>
            ) : (
              <ul className="flex flex-col">
                {list.map((s) => (
                  <li key={s.id} className="border-t border-surface-2">
                    <button
                      className="flex min-h-11 w-full flex-col gap-0.5 p-3 text-left"
                      onClick={() =>
                        setSheet({ initial: { id: s.id, playthroughId: s.playthrough_id, startedAt: s.started_at, endedAt: s.ended_at, comment: s.comment ?? "" } })
                      }
                    >
                      <span className="num flex justify-between gap-2">
                        <span>{formatLocal(s.started_at)} – {formatLocal(s.ended_at).slice(sameDay(s) ? 11 : 0)}</span>
                        <span className="font-semibold">{formatDuration(s.duration_seconds)}</span>
                      </span>
                      {s.comment && <span className="line-clamp-1 text-sm text-muted">{s.comment}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </details>
        );
      })}

      {sheet && defaultPlaythrough && (
        <SessionSheet
          key={sheet.initial?.id ?? "new"}
          playthroughs={sheetPlaythroughs}
          defaultPlaythroughId={defaultPlaythrough.id}
          initial={sheet.initial}
          onClose={() => setSheet(null)}
          onDone={(message) => {
            setSheet(null);
            flash(message);
          }}
          onDelete={requestDelete}
          onQueued={() => {
            setSheet(null);
            flash(uk.offline.saved);
          }}
        />
      )}

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-card bg-surface-2 p-3 shadow-lg">
          <span>{toast.text}</span>
          {toast.action && <button className="btn min-h-11 text-accent" onClick={toast.action.run}>{toast.action.label}</button>}
        </div>
      )}
    </section>
  );
}

function sameDay(s: Session) {
  return formatLocal(s.started_at).slice(0, 10) === formatLocal(s.ended_at).slice(0, 10);
}
