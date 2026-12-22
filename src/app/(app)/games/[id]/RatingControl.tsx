"use client";

import { useState, useTransition } from "react";
import { setRating } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

/** 5 зірок; шоста (♥) видима лише в улюблених (AD-9: rating 6). */
export function RatingControl({ gameId, initial }: { gameId: string; initial: number | null }) {
  const [rating, setLocal] = useState<number | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fav = rating === 6;

  function save(next: number | null) {
    const prev = rating;
    setLocal(next);
    setError(null);
    start(async () => {
      const res = await setRating(gameId, next);
      if (res?.error) {
        setLocal(prev);
        setError(res.error);
      }
    });
  }

  const filled = fav ? 5 : (rating ?? 0);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1" role="group" aria-label={uk.game.rating}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={pending}
            aria-label={uk.game.stars(n)}
            aria-pressed={n <= filled}
            onClick={() => save(!fav && rating === n ? null : n)}
            className={`flex size-11 items-center justify-center text-3xl ${n <= filled ? "text-star" : "text-star-empty"}`}
          >
            ★
          </button>
        ))}
        {fav && (
          <span className="flex items-center gap-1 text-fav" aria-label={uk.game.favorite}>
            <span className="text-3xl" aria-hidden="true">♥</span>
            <span className="text-sm font-semibold">{uk.game.favorite}</span>
          </span>
        )}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => save(fav ? 5 : 6)}
        className="btn self-start"
      >
        <span className={fav ? "text-fav" : ""} aria-hidden="true">♥</span>
        {fav ? uk.game.unmarkFavorite : uk.game.markFavorite}
      </button>
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
