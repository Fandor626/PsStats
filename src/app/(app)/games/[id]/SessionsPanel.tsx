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

const statusChip = {
  in_progress: "bg-accent/15 text-accent",
  completed: "bg-success/15 text-success",
  abandoned: "bg-surface-2 text-muted",
} as const;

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
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const [expandedPts, setExpandedPts] = useState<Set<string>>(new Set());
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
    setLeaving((l) => {
      const n = new Set(l);
      n.delete(id);
      return n;
    });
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
    setLeaving((l) => new Set(l).add(id));
    setTimeout(() => setHidden((h) => new Set(h).add(id)), 220);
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
      <div className="flex gap-2">
        {defaultPlaythrough && <PlayButton playthroughId={defaultPlaythrough.id} disabled={timerRunning} variant="full" />}
        <button className={`btn ${defaultPlaythrough ? "" : "btn-primary flex-1"}`} onClick={() => setSheet({})} disabled={playthroughs.length === 0}>
          + {uk.session.add}
        </button>
      </div>

      <div className="stagger flex flex-col gap-3">
        {playthroughs.map((p) => {
          const list = sessions.filter((s) => s.playthrough_id === p.id && !hidden.has(s.id));
          const expanded = expandedPts.has(p.id);
          const shown = mode === "game" && !expanded ? list.slice(0, 3) : list;
          return (
            <article key={p.id} className="overflow-hidden rounded-card border border-line bg-surface">
              {mode === "game" ? (
                <Link href={`/games/${gameId}/playthroughs/${p.id}`} className="press flex min-h-14 items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold">{p.label}</span>
                      {p.id === primaryId && <span className="text-sm text-star" title={uk.playthrough.primaryNow}>★</span>}
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${statusChip[p.status]}`}>{uk.library.status[p.status]}</span>
                    </span>
                    <span className="num text-sm text-muted">{formatDuration(p.totalSeconds)} · {uk.session.sessionsCount(list.length)}</span>
                  </span>
                  <span aria-hidden="true" className="text-xl text-muted">›</span>
                </Link>
              ) : (
                <div className="px-4 py-3">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold">{p.label}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusChip[p.status]}`}>{uk.library.status[p.status]}</span>
                  </span>
                  <span className="num text-sm text-muted">{formatDuration(p.totalSeconds)} · {uk.session.sessionsCount(list.length)}</span>
                </div>
              )}

              {mode === "game" && p.status === "in_progress" && (
                <div className="flex gap-2 px-4 pb-3">
                  <button className="btn min-h-10 flex-1 text-sm text-success" onClick={() => changeStatus(p.id, "completed")}>✓ {uk.playthrough.markCompleted}</button>
                  <button className="btn min-h-10 text-sm" onClick={() => changeStatus(p.id, "abandoned")}>{uk.playthrough.markAbandoned}</button>
                </div>
              )}

              {list.length === 0 ? (
                <p className="border-t border-line px-4 py-3 text-sm text-muted">{uk.session.noSessions}</p>
              ) : (
                <ul className="flex flex-col border-t border-line">
                  {shown.map((s, i) => (
                    <li key={s.id} className={`${i > 0 ? "border-t border-line" : ""} ${leaving.has(s.id) ? "anim-out" : ""}`}>
                      <button
                        className="press flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-surface-2"
                        onClick={() =>
                          setSheet({ initial: { id: s.id, playthroughId: s.playthrough_id, startedAt: s.started_at, endedAt: s.ended_at, comment: s.comment ?? "" } })
                        }
                      >
                        <span className="min-w-0">
                          <span className="num block text-sm">{formatLocal(s.started_at).slice(0, 10)} · {formatLocal(s.started_at).slice(11)}–{formatLocal(s.ended_at).slice(sameDay(s) ? 11 : 0)}</span>
                          {s.comment && <span className="line-clamp-1 text-sm text-muted">{s.comment}</span>}
                        </span>
                        <span className="num shrink-0 font-semibold">{formatDuration(s.duration_seconds)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {mode === "game" && list.length > 3 && (
                <button
                  className="w-full border-t border-line px-4 py-3 text-sm font-semibold text-accent transition-colors hover:bg-surface-2"
                  onClick={() => setExpandedPts((e) => { const n = new Set(e); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })}
                >
                  {expanded ? uk.game.sessionsLess : uk.game.sessionsMore(list.length)}
                </button>
              )}
            </article>
          );
        })}
      </div>

      {mode === "game" && (
        <button className="btn border border-dashed border-line bg-transparent text-muted" onClick={addPlaythrough}>{uk.game.newPlaythrough}</button>
      )}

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
        <div role="status" className="anim-toast fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-card bg-surface-2 p-3 shadow-lg">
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
