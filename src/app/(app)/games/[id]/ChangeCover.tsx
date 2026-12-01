"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateCover } from "@/features/games/actions";
import { resizeImage } from "@/features/games/image";
import { uk } from "@/i18n/uk";

export function ChangeCover({ gameId }: { gameId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <div>
      <label className="btn cursor-pointer text-sm">
        {uk.game.changePhoto}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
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
      {error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}
