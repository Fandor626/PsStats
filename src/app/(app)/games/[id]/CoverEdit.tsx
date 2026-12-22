"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateCover } from "@/features/games/actions";
import { resizeImage } from "@/features/games/image";
import { uk } from "@/i18n/uk";

/** Кнопка-камера на самій обкладинці: змінити фото там, де воно видно. */
export function CoverEdit({ gameId }: { gameId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <label
        title={uk.editDialog.changeCover}
        className="absolute bottom-1.5 right-1.5 grid size-10 cursor-pointer place-items-center rounded-full bg-black/65 text-white shadow-md backdrop-blur transition active:scale-90"
      >
        <span className="sr-only">{uk.editDialog.changeCover}</span>
        {pending ? (
          <span className="spinner" aria-hidden="true" />
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8h3l1.5-2h7L17 8h3v11H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" />
          </svg>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setError(null);
            start(async () => {
              try {
                const blob = await resizeImage(file);
                const fd = new FormData();
                fd.set("cover", blob, "cover.jpg");
                const res = await updateCover(gameId, fd);
                if (res?.error) setError(res.error);
                else router.refresh();
              } catch {
                setError(uk.newGame.photoInvalid);
              }
            });
          }}
        />
      </label>
      {error && <p role="alert" className="anim-shake absolute inset-x-0 -bottom-6 text-xs text-danger">{error}</p>}
    </>
  );
}
