"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteGame, updateGame, type FormState } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

type Props = { game: { id: string; title: string; developer: string; publisher: string; description: string; storyHours: string; price: string } };

export function EditGameForm({ game }: Props) {
  const [state, action, pending] = useActionState(
    (prev: FormState, fd: FormData) => updateGame(game.id, prev, fd),
    undefined,
  );
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-8">
      <form action={action} className="flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="title">{uk.newGame.name}</label>
          <input id="title" name="title" required maxLength={200} defaultValue={game.title} className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="developer">{uk.newGame.developer}</label>
          <input id="developer" name="developer" maxLength={200} defaultValue={game.developer} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="publisher">{uk.newGame.publisher}</label>
          <input id="publisher" name="publisher" maxLength={200} defaultValue={game.publisher} className="field" />
        </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="storyHours">{uk.newGame.storyHours}</label>
          <input id="storyHours" name="storyHours" inputMode="decimal" defaultValue={game.storyHours} className="field num" />
        </div>
        <div>
          <label className="label" htmlFor="price">{uk.price.label}</label>
          <input id="price" name="price" inputMode="decimal" defaultValue={game.price} placeholder={uk.price.placeholder} className="field num" />
        </div>
        </div>
        <div>
          <label className="label" htmlFor="description">{uk.newGame.description}</label>
          <textarea id="description" name="description" rows={5} maxLength={5000} defaultValue={game.description} className="field" />
        </div>
        {state?.error && <p role="alert" className="text-danger">{state.error}</p>}
        <button className="btn btn-primary sticky bottom-16 z-10 shadow-lg lg:static lg:self-start lg:shadow-none" disabled={pending} aria-busy={pending}>{pending ? uk.newGame.saving : uk.game.saveChanges}</button>
      </form>

      <section className="flex flex-col gap-2 border-t border-surface-2 pt-6">
        {!confirming ? (
          <button type="button" className="btn self-start text-danger" onClick={() => setConfirming(true)}>{uk.game.deleteGame}</button>
        ) : (
          <>
            <p role="alert" className="text-danger">{uk.game.confirmDeleteGame}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn bg-danger-strong text-white"
                disabled={deleting}
                onClick={() => startDelete(async () => {
                  const r = await deleteGame(game.id);
                  if (r?.error) setDeleteError(r.error);
                })}
              >
                {uk.game.confirmYes}
              </button>
              <button type="button" className="btn" onClick={() => setConfirming(false)}>{uk.game.cancel}</button>
            </div>
            {deleteError && <p role="alert" className="text-danger">{deleteError}</p>}
          </>
        )}
      </section>
    </div>
  );
}
