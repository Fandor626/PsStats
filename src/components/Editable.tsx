"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDialog } from "./useDialog";
import { uk } from "@/i18n/uk";

export const PencilIcon = ({ className = "size-5" }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4zM13.5 6.5l4 4" />
  </svg>
);

/** Кнопка-олівець: єдиний вигляд «змінити це» по всьому застосунку. */
export function PencilButton({ label, onClick, className = "" }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`btn size-10 shrink-0 !min-h-10 !px-0 text-muted hover:text-text ${className}`}
    >
      <PencilIcon />
    </button>
  );
}

/** Каркас модального вікна редагування: заголовок, вміст, «Скасувати»/«Зберегти», помилка, спінер. */
export function EditDialog({
  title,
  onClose,
  onSave,
  saveLabel,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Повертає рядок із помилкою або нічого при успіху (тоді вікно закривається). */
  onSave: () => Promise<string | void>;
  saveLabel?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDialog(ref, () => { if (!busy) onClose(); });

  return createPortal(
    <div className="anim-fade fixed inset-0 z-[60] flex items-end bg-black/60 md:items-center md:justify-center md:p-6" onClick={() => { if (!busy) onClose(); }}>
      <form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            const r = await onSave();
            if (typeof r === "string") {
              setError(r);
              setBusy(false);
            } else onClose();
          } catch {
            setError(uk.session.needOnline);
            setBusy(false);
          }
        }}
        className="anim-sheet mx-auto flex max-h-[92dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:rounded-2xl md:border md:border-line md:p-6"
      >
        <h2 className="text-xl font-semibold">{title}</h2>
        {children}
        {error && <p role="alert" className="anim-shake text-danger">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>{uk.game.cancel}</button>
          <button className="btn btn-primary" disabled={busy} aria-busy={busy}>{saveLabel ?? uk.game.saveChanges}</button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

/** Вікно з одним текстовим полем (назва, нотатка, відгук, ціль…). */
export function TextEditDialog({
  title,
  label,
  initial,
  multiline,
  rows = 5,
  maxLength = 200,
  inputMode,
  placeholder,
  hint,
  onSave,
  onClose,
}: {
  title: string;
  label?: string;
  initial: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  inputMode?: "text" | "decimal" | "numeric";
  placeholder?: string;
  hint?: string;
  onSave: (value: string) => Promise<string | void>;
  onClose: () => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <EditDialog title={title} onClose={onClose} onSave={() => onSave(value)}>
      <div>
        <label className="label" htmlFor="edit-field">{label ?? title}</label>
        {multiline ? (
          <textarea id="edit-field" data-autofocus rows={rows} maxLength={maxLength} className="field" value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} />
        ) : (
          <input id="edit-field" data-autofocus maxLength={maxLength} inputMode={inputMode} className={`field ${inputMode === "decimal" || inputMode === "numeric" ? "num" : ""}`} value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} />
        )}
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
    </EditDialog>
  );
}

/** Картка «підпис + значення + олівець»: натискання на картку чи олівець відкриває вікно редагування. */
export function EditableCard({
  label,
  value,
  emptyText,
  dialogTitle,
  multiline,
  rows,
  maxLength,
  inputMode,
  placeholder,
  hint,
  suffix,
  onSave,
}: {
  label: string;
  value: string;
  emptyText: string;
  dialogTitle?: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  inputMode?: "text" | "decimal" | "numeric";
  placeholder?: string;
  hint?: string;
  suffix?: string;
  onSave: (value: string) => Promise<string | void>;
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(value);
  const [flash, setFlash] = useState(false);
  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(true); } }}
        className={`press flex cursor-pointer items-start justify-between gap-3 rounded-card border border-line bg-surface p-4 hover:bg-surface-2 ${flash ? "anim-in" : ""}`}
        aria-label={`${uk.editDialog.edit}: ${label}`}
      >
        <span className="min-w-0">
          <span className="block text-sm text-muted">{label}</span>
          <span className={`mt-0.5 block whitespace-pre-line break-words ${current.trim() ? "" : "text-muted"} ${multiline ? "line-clamp-4" : ""}`}>
            {current.trim() ? `${current}${suffix ?? ""}` : emptyText}
          </span>
        </span>
        <span className="mt-0.5 text-muted" aria-hidden="true"><PencilIcon /></span>
      </div>
      {open && (
        <TextEditDialog
          title={dialogTitle ?? label}
          label={label}
          initial={current}
          multiline={multiline}
          rows={rows}
          maxLength={maxLength}
          inputMode={inputMode}
          placeholder={placeholder}
          hint={hint}
          onClose={() => setOpen(false)}
          onSave={async (v) => {
            const err = await onSave(v);
            if (typeof err === "string") return err;
            setCurrent(v.trim() === "" ? "" : v);
            setFlash(true);
            setTimeout(() => setFlash(false), 400);
          }}
        />
      )}
    </>
  );
}
