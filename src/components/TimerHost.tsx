"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelTimer, pauseTimer, resumeTimer, stopTimer } from "@/features/sessions/timer-actions";
import { uk } from "@/i18n/uk";
import Link from "next/link";

export type TimerInfo = { startedAt: string; pausedAt: string | null; accumulatedSeconds: number; gameId: string; gameTitle: string };

function clock(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${z(Math.floor(s / 3600))}:${z(Math.floor((s % 3600) / 60))}:${z(s % 60)}`;
}

/** Смуга «Зараз граю» над навігацією на всіх екранах, плюс повідомлення про результат. */
export function TimerHost({ timer }: { timer: TimerInfo | null }) {
  const router = useRouter();
  const [now, setNow] = useState<number | null>(null);
  const [realMinutes, setRealMinutes] = useState("");
  const [comment, setComment] = useState("");
  const [asking, setAsking] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!timer) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [timer]);

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  function flash(text: string) {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  const elapsed = timer
    ? timer.accumulatedSeconds + (timer.pausedAt || now === null ? 0 : Math.max(0, Math.round((now - Date.parse(timer.startedAt)) / 1000)))
    : 0;
  const forgotten = !!timer && !timer.pausedAt && elapsed > 6 * 3600;

  return (
    <>
      {toast && (
        <div role="status" className="anim-toast fixed inset-x-4 bottom-36 z-40 mx-auto max-w-md rounded-card border border-line bg-surface-2 p-3 shadow-lg lg:bottom-24 lg:left-auto lg:right-6 lg:mx-0">{toast}</div>
      )}
      {timer && (
        <div className="fixed inset-x-0 bottom-14 z-20 border-t border-accent/40 bg-surface-2 pb-[env(safe-area-inset-bottom)] lg:inset-x-auto lg:bottom-6 lg:right-24 lg:w-[28rem] lg:rounded-card lg:border lg:shadow-lg">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-2 lg:px-4">
            <Link href={`/games/${timer.gameId}`} className="min-w-0 flex-1">
              <span className="block text-xs text-muted">{timer.pausedAt ? uk.timer.pausedLabel : uk.timer.playing}</span>
              <span className="block truncate font-semibold">{timer.gameTitle}</span>
            </Link>
            <span className="num text-xl font-semibold" aria-live="off">
              {clock(elapsed)}
            </span>
            {!asking && !confirmCancel && (
              <>
                <button
                  className="btn min-h-11"
                  disabled={pending}
                  onClick={() => start(async () => {
                    const r = timer.pausedAt ? await resumeTimer() : await pauseTimer();
                    if ("error" in r) flash(r.error);
                    router.refresh();
                  })}
                >
                  {timer.pausedAt ? uk.timer.resume : uk.timer.pause}
                </button>
                <button className="btn btn-primary min-h-11" disabled={pending} onClick={() => { setRealMinutes(String(Math.round(elapsed / 60))); setAsking(true); }}>{uk.timer.stop}</button>
                <button className="btn min-h-11" disabled={pending} onClick={() => setConfirmCancel(true)} aria-label={uk.timer.cancel} title={uk.timer.cancel}>✕</button>
              </>
            )}
            {asking && (
              <form
                className="flex w-full flex-wrap gap-2"
                onKeyDown={(e) => { if (e.key === "Escape") setAsking(false); }}
                onSubmit={(e) => {
                  e.preventDefault();
                  start(async () => {
                    const mins = forgotten && realMinutes !== "" ? Number(realMinutes) : undefined;
                    const r = await stopTimer(comment, mins);
                    setAsking(false);
                    setComment("");
                    flash("error" in r ? r.error : r.message);
                    router.refresh();
                  });
                }}
              >
                {forgotten && (
                  <label className="flex w-full flex-col gap-1 text-sm">
                    <span className="text-warn">{uk.timer.forgotten}</span>
                    <input className="field" type="number" min={0} max={1440} inputMode="numeric" value={realMinutes} onChange={(e) => setRealMinutes(e.target.value)} aria-label={uk.timer.realMinutes} placeholder={uk.timer.realMinutes} />
                  </label>
                )}
                <input className="field min-w-0 flex-1" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={uk.timer.comment} maxLength={2000} aria-label={uk.timer.comment} autoFocus />
                <button className="btn btn-primary" disabled={pending} aria-busy={pending}>{uk.timer.stop}</button>
              </form>
            )}
            {confirmCancel && (
              <div className="flex w-full flex-wrap items-center gap-2">
                <span className="text-danger">{uk.timer.confirmCancel}</span>
                <button
                  className="btn bg-danger-strong text-white"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await cancelTimer();
                      setConfirmCancel(false);
                      flash("error" in r ? r.error : r.message);
                      router.refresh();
                    })
                  }
                >
                  {uk.playthrough.confirmYes}
                </button>
                <button className="btn" onClick={() => setConfirmCancel(false)}>{uk.game.cancel}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
