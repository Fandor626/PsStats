"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDialog } from "./useDialog";
import { uk } from "@/i18n/uk";

/**
 * Єдине підтвердження для незворотних дій (видалення, скидання). Типово фокус на «Скасувати»,
 * Escape й клік поза вікном скасовують, а під час виконання кнопка показує спінер.
 */
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  cancelLabel,
  danger = true,
  onConfirm,
  onCancel,
}: {
  title: string;
  text?: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => Promise<string | void> | string | void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDialog(ref, () => { if (!busy) onCancel(); });

  return createPortal(
    <div className="anim-fade fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4" onClick={() => { if (!busy) onCancel(); }}>
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={text ? "confirm-text" : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="anim-in flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-2xl"
      >
        <h2 id="confirm-title" className="text-xl font-semibold">{title}</h2>
        {text && <p id="confirm-text" className="text-muted">{text}</p>}
        {error && <p role="alert" className="anim-shake text-danger">{error}</p>}
        <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" data-autofocus className="btn" disabled={busy} onClick={onCancel}>{cancelLabel ?? uk.game.cancel}</button>
          <button
            type="button"
            className={`btn text-white ${danger ? "bg-danger-strong" : "btn-primary"}`}
            disabled={busy}
            aria-busy={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                const r = await onConfirm();
                if (typeof r === "string") {
                  setError(r);
                  setBusy(false);
                }
              } catch {
                setError(uk.errors.generic);
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
