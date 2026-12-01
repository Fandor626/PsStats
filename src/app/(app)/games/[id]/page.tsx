import Link from "next/link";
import { Cover } from "@/features/games/Cover";
import { getGame } from "@/features/games/queries";
import { uk } from "@/i18n/uk";
import { ChangeCover } from "./ChangeCover";
import { RatingControl } from "./RatingControl";
import { ReviewForm } from "./ReviewForm";

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { game, playthroughs, coverUrl } = await getGame(id);
  const credits = [game.developer, game.publisher].filter(Boolean).join(" · ");

  return (
    <main className="flex flex-col gap-6">
      <Link href="/" className="text-accent">← {uk.game.back}</Link>

      <header className="flex gap-4">
        <div className="flex shrink-0 flex-col gap-2">
          <Cover title={game.title} url={coverUrl} className="aspect-[3/4] w-32 rounded-card" />
          <ChangeCover gameId={game.id} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-[28px] font-bold leading-tight">{game.title}</h1>
          {credits && <p className="text-muted">{credits}</p>}
          <RatingControl gameId={game.id} initial={game.rating} />
        </div>
      </header>

      <section className="grid grid-cols-3 gap-2 text-center" aria-label="Підсумок">
        <Tile label={uk.game.hoursTotal} value={`0 ${uk.library.hours}`} />
        <Tile label={uk.game.primary} value={uk.game.noValue} />
        <Tile label={uk.game.storyTime} value={game.story_hours != null ? `${game.story_hours} ${uk.library.hours}` : uk.game.noValue} />
      </section>
      {game.field_sources?.story_hours === "ai_estimate" && (
        <p className="-mt-4 text-sm text-warn">{uk.newGame.aiEstimate}</p>
      )}
      <p className="-mt-4 text-sm text-muted">{uk.game.mock}</p>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">{uk.game.playthroughs}</h2>
        {playthroughs.length === 0 ? (
          <p className="text-muted">{uk.game.noPlaythroughs}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {playthroughs.map((p, i) => (
              <li key={p.id} className="flex items-center justify-between rounded-card bg-surface p-3">
                <span>{p.name ?? `${uk.game.unnamedPlaythrough} ${i + 1}`}</span>
                <span className="text-sm font-semibold text-accent">{uk.library.status[p.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {game.metadata_source === "rawg" && game.source_url && (
        <p className="text-sm text-muted">
          <a href={game.source_url} target="_blank" rel="noopener noreferrer" className="text-accent underline">
            {uk.newGame.rawgAttribution}
          </a>
        </p>
      )}

      <ReviewForm gameId={game.id} initial={game.review ?? ""} />

      {game.description && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">{uk.game.description}</h2>
          <p className="whitespace-pre-line text-muted">{game.description}</p>
        </section>
      )}
    </main>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-surface p-3">
      <div className="num text-xl font-semibold">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
