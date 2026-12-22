"use client";

import { useRef, useState, useTransition } from "react";
import { useDialog } from "@/components/useDialog";
import { dateToLocal, localToDate, resolveSession, type Field } from "@/domain/time";
import { isNetworkError } from "@/domain/queue";
import { createSession, updateSession } from "@/features/sessions/actions";
import { queueAdd } from "@/features/sessions/offline-queue";
import { uk } from "@/i18n/uk";

export type SheetPlaythrough = { id: string; label: string };
export type SheetInitial = { id: string; playthroughId: string; startedAt: string; endedAt: string; comment: string };

/** Один компонент без режимів (EXPERIENCE): користувач заповнює будь-які два поля, третє рахується само. */
export function SessionSheet(props: {
  playthroughs: SheetPlaythrough[];
  defaultPlaythroughId: string;
  initial?: SheetInitial;
  onClose: () => void;
  onDone: (message: string) => void;
  onQueued?: () => void;
  onDelete?: (id: string) => void;
}) {
  const { initial } = props;
  const [playthroughId, setPlaythroughId] = useState(initial?.playthroughId ?? props.defaultPlaythroughId);
  // given = [старіше, новіше] із двох вхідних полів; третє розрахункове.
  const [given, setGiven] = useState<[Field, Field]>(initial ? ["start", "end"] : ["end", "duration"]);
  const [start, setStart] = useState(initial ? dateToLocal(new Date(initial.startedAt)) : "");
  const [end, setEnd] = useState(initial ? dateToLocal(new Date(initial.endedAt)) : dateToLocal(new Date()));
  const [dur, setDur] = useState(initial ? Math.max(1, Math.round((Date.parse(initial.endedAt) - Date.parse(initial.startedAt)) / 60000)) : 60);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  // Escape/клік по тлу: якщо є незбережені зміни — спершу питаємо, щоб не втратити введене.
  const requestClose = useRef(() => {});
  requestClose.current = () => {
    if (dirty && !confirmClose) setConfirmClose(true);
    else props.onClose();
  };
  useDialog(formRef, () => requestClose.current());
  // Один clientId на відкриту форму: повторна відправка (також із черги) не створить дубль.
  const [clientId] = useState(() => crypto.randomUUID());

  const res = resolveSession({
    given,
    start: localToDate(start),
    end: localToDate(end),
    durationSeconds: dur * 60,
  });
  const shown = res.ok
    ? { start: dateToLocal(res.startedAt), end: dateToLocal(res.endedAt), dur: Math.round(res.durationSeconds / 60) }
    : { start, end, dur };
  const computed: Field = (["start", "end", "duration"] as Field[]).find((f) => !given.includes(f))!;

  function edit(field: Field, patch: { start?: string; end?: string; dur?: number }) {
    setDirty(true);
    setStart(patch.start ?? shown.start);
    setEnd(patch.end ?? shown.end);
    setDur(patch.dur ?? shown.dur);
    setGiven((prev) => (prev.includes(field) ? (prev[0] === field ? [prev[1], field] : prev) : [prev[1], field]));
    setError(null);
  }

  const hours = Math.floor(shown.dur / 60);
  const minutes = shown.dur % 60;
  const auto = <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">{uk.session.auto}</span>;
  const problem = res.ok ? null : res.error === "end_before_start" ? uk.session.endBeforeStart : res.error === "invalid_duration" ? uk.session.invalidDuration : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!res.ok) return;
    setError(null);
    startTransition(async () => {
      const payload = { playthroughId, given, startLocal: shown.start, endLocal: shown.end, durationMinutes: shown.dur, comment };
      const queue = () => {
        queueAdd({ clientId, payload, createdAt: Date.now() });
        props.onQueued?.();
      };
      // Нову сесію без мережі зберігаємо на пристрої; редагування без мережі неможливе.
      if (!initial && typeof navigator !== "undefined" && navigator.onLine === false) return queue();
      try {
        const r = initial ? await updateSession(initial.id, payload) : await createSession({ ...payload, clientId });
        if ("error" in r) setError(r.error);
        else props.onDone(r.message);
      } catch (e) {
        if (!initial && isNetworkError(e)) queue();
        else setError(uk.session.needOnline);
      }
    });
  }

  return (
    <div className="anim-fade fixed inset-0 z-30 flex items-end bg-black/60 md:items-center md:justify-center md:p-6" onClick={() => requestClose.current()}>
      <form
        ref={formRef}
        onChange={() => setDirty(true)}
        role="dialog"
        aria-modal="true"
        aria-label={initial ? uk.session.editTitle : uk.session.addTitle}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="anim-sheet mx-auto flex max-h-[92dvh] w-full max-w-3xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-surface p-4 md:max-w-xl md:rounded-2xl md:border md:border-line md:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <h2 className="text-xl font-semibold">{initial ? uk.session.editTitle : uk.session.addTitle}</h2>

        <div>
          <label className="label" htmlFor="s-pt">{uk.session.playthrough}</label>
          <select id="s-pt" className="field" value={playthroughId} onChange={(e) => setPlaythroughId(e.target.value)}>
            {props.playthroughs.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="s-start">{uk.session.start}{computed === "start" && auto}</label>
          <input id="s-start" type="datetime-local" className="field num" value={shown.start} onChange={(e) => edit("start", { start: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="s-end">{uk.session.end}{computed === "end" && auto}</label>
          <input id="s-end" type="datetime-local" className="field num" value={shown.end} onChange={(e) => edit("end", { end: e.target.value })} />
        </div>
        <div>
          <span className="label">{uk.session.duration}{computed === "duration" && auto}</span>
          <div className="flex items-center gap-2">
            <input aria-label={uk.session.hours} type="number" inputMode="numeric" min={0} className="field num w-24" value={hours}
              onChange={(e) => edit("duration", { dur: Math.max(0, Number(e.target.value) || 0) * 60 + minutes })} />
            <span className="text-muted">{uk.session.hours}</span>
            <input aria-label={uk.session.minutes} type="number" inputMode="numeric" min={0} max={59} className="field num w-24" value={minutes}
              onChange={(e) => edit("duration", { dur: hours * 60 + Math.min(59, Math.max(0, Number(e.target.value) || 0)) })} />
            <span className="text-muted">{uk.session.minutes}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {uk.session.chips.map(([label, m]) => (
              <button key={label} type="button" className="btn min-h-11 rounded-full text-sm" onClick={() => edit("duration", { dur: m })}>{label}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="s-comment">{uk.session.comment}</label>
          <textarea id="s-comment" rows={2} maxLength={2000} className="field" value={comment} placeholder={uk.session.commentPlaceholder} onChange={(e) => setComment(e.target.value)} />
        </div>

        {problem && <p role="alert" className="text-danger">{problem}</p>}
        {res.ok && res.warnLong && <p role="status" className="text-warn">{uk.session.longWarning}</p>}
        {error && <p role="alert" className="text-danger">{error}</p>}

        {confirmClose && (
          <div role="alertdialog" aria-label={uk.session.discardTitle} className="flex flex-wrap items-center gap-2 rounded-card border border-warn/50 bg-surface-2 p-3">
            <span className="flex-1 text-warn">{uk.session.discardTitle}</span>
            <button type="button" className="btn bg-danger-strong text-white" onClick={props.onClose}>{uk.session.discard}</button>
            <button type="button" className="btn" data-autofocus onClick={() => setConfirmClose(false)}>{uk.session.keepEditing}</button>
          </div>
        )}

        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" disabled={pending || !res.ok}>{pending ? uk.session.saving : uk.session.save}</button>
          <button type="button" className="btn" onClick={() => requestClose.current()}>{uk.session.cancel}</button>
        </div>
        {initial && props.onDelete && (
          <button type="button" className="btn text-danger" onClick={() => props.onDelete?.(initial.id)}>{uk.session.delete}</button>
        )}
      </form>
    </div>
  );
}
