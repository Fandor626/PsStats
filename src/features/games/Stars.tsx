import { uk } from "@/i18n/uk";

/** Лише для показу (бібліотека). Шоста зірка видима тільки в улюблених. */
export function Stars({ rating }: { rating: number | null }) {
  if (!rating) return null;
  const fav = rating === 6;
  const filled = fav ? 5 : rating;
  return (
    <span className="inline-flex items-center gap-0.5 text-sm" aria-label={fav ? uk.game.favorite : uk.game.stars(rating)}>
      <span className="text-star" aria-hidden="true">{"★".repeat(filled)}</span>
      <span className="text-muted" aria-hidden="true">{"★".repeat(5 - filled)}</span>
      {fav && <span className="text-fav" aria-hidden="true">♥</span>}
    </span>
  );
}
