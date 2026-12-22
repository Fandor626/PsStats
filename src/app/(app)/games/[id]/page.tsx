import { BackLink } from "@/components/BackLink";
import { Cover } from "@/features/games/Cover";
import { getActiveTimer, getGame } from "@/features/games/queries";
import { effectivePrimary } from "@/domain/primary";
import { formatDuration } from "@/domain/time";
import { forecastCompletion } from "@/domain/forecast";
import { uk } from "@/i18n/uk";
import { CoverEdit } from "./CoverEdit";
import { EditGameButton } from "./EditGameDialog";
import { GameMenu } from "./GameMenu";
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

  const latest = [...playthroughs].sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
  const stats = [
    { label: uk.game.hoursTotal, value: formatDuration(totalSeconds) },
    { label: uk.game.primary, value: primary ? formatDuration(primary.totalSeconds) : uk.game.noValue },
    { label: uk.game.storyTime, value: game.story_hours != null ? `${game.story_hours} ${uk.library.hours}` : uk.game.noValue },
    ...(game.price_uah != null
      ? [{ label: uk.price.perHour, value: totalSeconds >= 600 ? `${(Number(game.price_uah) / (totalSeconds / 3600)).toLocaleString("uk-UA", { maximumFractionDigits: 2 })} ${uk.price.perHourShort}` : uk.price.notEnough }]
      : []),
  ];
  const chip = { in_progress: "bg-accent/15 text-accent", completed: "bg-success/15 text-success", abandoned: "bg-surface-2 text-muted" } as const;

  return (
    <main className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <BackLink fallback="/">{uk.game.back}</BackLink>
        <GameMenu gameId={game.id} title={game.title} shelf={game.shelf ?? "library"} />
      </div>

      <header className="flex items-start gap-4">
        <div className="relative shrink-0">
          <Cover title={game.title} url={coverUrl} className="aspect-[3/4] w-28 rounded-card shadow-md sm:w-36" />
          <CoverEdit gameId={game.id} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start justify-between gap-1">
            <h1 className="text-[26px] font-bold leading-tight">{game.title}</h1>
            <EditGameButton
              game={{
                id: game.id,
                title: game.title,
                developer: game.developer ?? "",
                publisher: game.publisher ?? "",
                description: game.description ?? "",
                storyHours: game.story_hours === null ? "" : String(game.story_hours),
                price: game.price_uah === null || game.price_uah === undefined ? "" : String(game.price_uah),
              }}
            />
          </div>
          {credits && <p className="text-sm text-muted">{credits}</p>}
          <div className="flex flex-wrap gap-1.5">
            {game.shelf && game.shelf !== "library" && (
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-muted">{uk.shelf[game.shelf]}</span>
            )}
            {latest && <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${chip[latest.status]}`}>{uk.library.status[latest.status]}</span>}
          </div>
          <RatingControl gameId={game.id} initial={game.rating} />
        </div>
      </header>

      <section className="grid grid-cols-2 divide-line overflow-hidden rounded-card border border-line bg-surface sm:grid-cols-4" aria-label="Підсумок">
        {stats.map((t, i) => (
          <div key={t.label} className={`p-3 text-center ${i % 2 === 1 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line sm:border-t-0" : ""} ${i > 0 ? "sm:border-l sm:border-line" : ""}`}>
            <div className="num text-lg font-semibold leading-tight">{t.value}</div>
            <div className="text-xs text-muted">{t.label}</div>
          </div>
        ))}
      </section>
      {forecastLine && <p className="-mt-2 text-sm text-muted">{forecastLine}</p>}
      {game.field_sources?.story_hours === "ai_estimate" && (
        <p className="-mt-2 text-sm text-warn">{uk.newGame.aiEstimate}</p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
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
          <ReviewForm gameId={game.id} initial={game.review ?? ""} />
        </div>

        <aside className="flex flex-col gap-4">
          {(game.genres?.length > 0 || game.released_year) && (
            <p className="text-sm text-muted">
              {[game.released_year, game.genres?.join(", "), game.platforms?.slice(0, 4).join(", ")].filter(Boolean).join(" · ")}
            </p>
          )}

          {game.description && (
            <details className="group rounded-card border border-line bg-surface">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-2 font-semibold">
                {uk.game.description}
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
              </summary>
              <p className="whitespace-pre-line border-t border-line p-4 text-muted">{game.description}</p>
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
