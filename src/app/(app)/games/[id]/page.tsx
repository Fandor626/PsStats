import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { Cover } from "@/features/games/Cover";
import { getActiveTimer, getGame } from "@/features/games/queries";
import { effectivePrimary } from "@/domain/primary";
import { formatDuration } from "@/domain/time";
import { forecastCompletion } from "@/domain/forecast";
import { uk } from "@/i18n/uk";
import { ChangeCover } from "./ChangeCover";
import { GameMetaControls } from "./GameMetaControls";
import { RatingControl } from "./RatingControl";
import { ReviewForm } from "./ReviewForm";
import { SessionsPanel } from "./SessionsPanel";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { game } = await getGame(id);
  return { title: game.title };
}

export default async function GamePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ add?: string }> }) {
  const { id } = await params;
  const { add } = await searchParams;
  const [timer, { game, playthroughs, coverUrl, sessions, playthroughSeconds, totalSeconds, primaryExplicitId }] = await Promise.all([getActiveTimer(), getGame(id)]);
  const primary = effectivePrimary(
    playthroughs.map((p) => ({ id: p.id, status: p.status, totalSeconds: playthroughSeconds[p.id] ?? 0, createdAt: p.created_at })),
    primaryExplicitId,
  );
  const credits = [game.developer, game.publisher].filter(Boolean).join(" · ");

  const fc = forecastCompletion({
    storyHours: game.story_hours != null ? Number(game.story_hours) : null,
    playedSeconds: primary?.totalSeconds ?? totalSeconds,
    sessions: sessions.map((x) => ({ startedAt: x.started_at, durationSeconds: x.duration_seconds })),
  });
  const forecastLine =
    fc.kind === "estimate"
      ? uk.forecast.estimate(fc.remainingHours, fc.hoursPerWeek, fc.finishDate)
      : fc.kind === "done"
        ? uk.forecast.done
        : null;

  return (
    <main className="flex flex-col gap-6">
      <BackLink fallback="/">{uk.game.back}</BackLink>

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

      <section className={`grid gap-2 text-center ${game.price_uah != null ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`} aria-label="Підсумок">
        <Tile label={uk.game.hoursTotal} value={formatDuration(totalSeconds)} />
        <Tile label={uk.game.primary} value={primary ? formatDuration(primary.totalSeconds) : uk.game.noValue} />
        <Tile label={uk.game.storyTime} value={game.story_hours != null ? `${game.story_hours} ${uk.library.hours}` : uk.game.noValue} />
        {game.price_uah != null && (
          <Tile
            label={uk.price.perHour}
            value={totalSeconds >= 600 ? `${(Number(game.price_uah) / (totalSeconds / 3600)).toLocaleString("uk-UA", { maximumFractionDigits: 2 })} ${uk.price.perHourShort}` : uk.price.notEnough}
          />
        )}
      </section>
      {forecastLine && <p className="-mt-4 text-sm text-muted">{forecastLine}</p>}
      {game.field_sources?.story_hours === "ai_estimate" && (
        <p className="-mt-4 text-sm text-warn">{uk.newGame.aiEstimate}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-2" aria-labelledby="pts-h">
            <h2 id="pts-h" className="text-xl font-semibold">{uk.game.playthroughs}</h2>
            <SessionsPanel
              gameId={game.id}
              primaryId={primary?.id ?? null}
              hasExplicitPrimary={!!primaryExplicitId}
              autoOpen={add === "1"}
              timerRunning={!!timer}
              playthroughs={playthroughs.map((p, i) => ({
                id: p.id,
                label: p.name ?? `${uk.game.unnamedPlaythrough} ${i + 1}`,
                status: p.status,
                totalSeconds: playthroughSeconds[p.id] ?? 0,
              }))}
              sessions={sessions}
            />
          </section>
          <ReviewForm gameId={game.id} initial={game.review ?? ""} />
        </div>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-wrap gap-2">
            <Link href={`/stats/games/${game.id}`} className="btn text-accent">{uk.game.gameStatsLink} ›</Link>
            <Link href={`/games/${game.id}/edit`} className="btn">{uk.game.edit}</Link>
          </div>

          <GameMetaControls gameId={game.id} shelf={game.shelf ?? "library"} />

          {(game.genres?.length > 0 || game.released_year) && (
            <p className="text-sm text-muted">
              {[game.released_year, game.genres?.join(", "), game.platforms?.slice(0, 4).join(", ")].filter(Boolean).join(" · ")}
            </p>
          )}

          {game.description && (
            <details className="group rounded-card border border-line bg-surface p-4 lg:open:block" open>
              <summary className="cursor-pointer text-xl font-semibold marker:text-muted">{uk.game.description}</summary>
              <p className="mt-2 whitespace-pre-line text-muted">{game.description}</p>
            </details>
          )}

          {game.metadata_source === "rawg" && game.source_url && (
            <p className="text-sm text-muted">
              <a href={game.source_url} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                {uk.newGame.rawgAttribution}
              </a>
            </p>
          )}
        </aside>
      </div>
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
