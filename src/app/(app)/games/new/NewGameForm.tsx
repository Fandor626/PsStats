"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createGame } from "@/features/games/actions";
import { Cover } from "@/features/games/Cover";
import { resizeImage } from "@/features/games/image";
import { uk } from "@/i18n/uk";

export function NewGameForm() {
  const [state, formAction, pending] = useActionState(createGame, undefined);
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const blob = useRef<Blob | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    try {
      const resized = await resizeImage(file);
      blob.current = resized;
      setPreview(URL.createObjectURL(resized));
    } catch {
      setPhotoError(uk.newGame.photoInvalid);
    }
  }

  return (
    <form
      action={(fd) => {
        if (blob.current) fd.set("cover", blob.current, "cover.jpg");
        formAction(fd);
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex items-center gap-4">
        <Cover title={title || "?"} url={preview} className="aspect-[3/4] w-28 shrink-0 rounded-card" />
        <label className="btn cursor-pointer">
          {preview ? uk.newGame.replacePhoto : uk.newGame.uploadPhoto}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPick(e.target.files?.[0])} />
        </label>
      </div>
      {photoError && <p role="alert" className="text-danger">{photoError}</p>}

      <div>
        <label className="label" htmlFor="title">{uk.newGame.name}</label>
        <input id="title" name="title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="developer">{uk.newGame.developer}</label>
        <input id="developer" name="developer" maxLength={200} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="publisher">{uk.newGame.publisher}</label>
        <input id="publisher" name="publisher" maxLength={200} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="storyHours">{uk.newGame.storyHours}</label>
        <input id="storyHours" name="storyHours" inputMode="decimal" className="field num" />
      </div>
      <div>
        <label className="label" htmlFor="description">{uk.newGame.description}</label>
        <textarea id="description" name="description" rows={4} maxLength={5000} className="field" />
      </div>

      <p className="text-sm text-muted">{uk.newGame.manualNote}</p>
      {state?.error && <p role="alert" className="text-danger">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? uk.newGame.saving : uk.newGame.save}
      </button>
    </form>
  );
}
