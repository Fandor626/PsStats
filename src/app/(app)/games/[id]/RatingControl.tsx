"use client";

import { useState, useTransition } from "react";
import { setRating } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

/** 5 зірок; шоста (♥) видима лише в улюблених (AD-9: rating 6). */
export function RatingControl({ gameId, initial }: { gameId: string; initial: number | null }) {
  const [rating, setLocal] = useState<number | null>(initial);
  const [pop, setPop] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fav = rating === 6;

  function save(next: number | null) {
    setPop(next === 6 ? "heart" : next ? String(next) : null);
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
    <div className="flex flex-col gap-1">
      <div className="-ml-1 flex items-center" role="group" aria-label={uk.game.rating}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={pending}
            aria-label={uk.game.stars(n)}
            aria-pressed={n <= filled}
            onClick={() => save(!fav && rating === n ? null : n)}
            className={`flex size-10 items-center justify-center text-[26px] leading-none transition-colors active:scale-90 ${n <= filled ? "text-star" : "text-star-empty"} ${pop === String(n) ? "anim-star" : ""}`}
          >
            ★
          </button>
        ))}
        <button
          type="button"
          disabled={pending}
          aria-pressed={fav}
          aria-label={fav ? uk.game.unmarkFavorite : uk.game.markFavorite}
          title={fav ? uk.game.unmarkFavorite : uk.game.markFavorite}
          onClick={() => save(fav ? 5 : 6)}
          className={`ml-1 flex size-10 items-center justify-center text-[26px] leading-none transition-colors active:scale-90 ${fav ? "text-fav" : "text-star-empty"}`}
        >
          <span key={pop} className={pop === "heart" ? "anim-heart" : ""} aria-hidden="true">{fav ? "♥" : "♡"}</span>
        </button>
      </div>
      {error && <p role="alert" className="anim-shake text-danger">{error}</p>}
    </div>
  );
}
