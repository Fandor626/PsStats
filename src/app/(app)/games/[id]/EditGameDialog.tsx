"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { updateGame } from "@/features/games/actions";
import { PencilButton } from "@/components/Editable";
import { useDialog } from "@/components/useDialog";
import { uk } from "@/i18n/uk";

export type EditableGame = { id: string; title: string; developer: string; publisher: string; description: string; storyHours: string; price: string };

/** Олівець біля назви: відкриває вікно редагування гри (назва, розробник, видавець, години, ціна, опис). */
export function EditGameButton({ game }: { game: EditableGame }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PencilButton label={uk.editDialog.game} onClick={() => setOpen(true)} className="mt-0.5" />
      {open && <EditDialog game={game} onClose={() => setOpen(false)} />}
    </>
  );
}

function EditDialog({ game, onClose }: { game: EditableGame; onClose: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState((prev: Awaited<ReturnType<typeof updateGame>>, fd: FormData) => updateGame(game.id, prev, fd), undefined);
  useDialog(ref, onClose);

  useEffect(() => {
    if (state?.ok) {
      router.refresh();
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return createPortal(
    <div className="anim-fade fixed inset-0 z-[60] flex items-end bg-black/60 md:items-center md:justify-center md:p-6" onClick={onClose}>
      <form
        ref={ref}
        action={action}
        role="dialog"
        aria-modal="true"
        aria-label={uk.editDialog.game}
        onClick={(e) => e.stopPropagation()}
        className="anim-sheet mx-auto flex max-h-[92dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-2xl bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:rounded-2xl md:border md:border-line md:p-6"
      >
        <h2 className="text-xl font-semibold">{uk.editDialog.game}</h2>
        <div>
          <label className="label" htmlFor="e-title">{uk.newGame.name}</label>
          <input id="e-title" name="title" required maxLength={200} defaultValue={game.title} className="field" data-autofocus />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="e-dev">{uk.newGame.developer}</label>
            <input id="e-dev" name="developer" maxLength={200} defaultValue={game.developer} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="e-pub">{uk.newGame.publisher}</label>
            <input id="e-pub" name="publisher" maxLength={200} defaultValue={game.publisher} className="field" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="e-hours">{uk.newGame.storyHours}</label>
            <input id="e-hours" name="storyHours" inputMode="decimal" defaultValue={game.storyHours} className="field num" />
          </div>
          <div>
            <label className="label" htmlFor="e-price">{uk.price.label}</label>
            <input id="e-price" name="price" inputMode="decimal" defaultValue={game.price} placeholder={uk.price.placeholder} className="field num" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="e-desc">{uk.newGame.description}</label>
          <textarea id="e-desc" name="description" rows={4} maxLength={5000} defaultValue={game.description} className="field" />
        </div>
        {state?.error && <p role="alert" className="anim-shake text-danger">{state.error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn" onClick={onClose}>{uk.game.cancel}</button>
          <button className="btn btn-primary" disabled={pending} aria-busy={pending}>{pending ? uk.newGame.saving : uk.game.saveChanges}</button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
