import Link from "next/link";
import { effectivePrimary } from "@/domain/primary";
import { dateToLocal, formatDuration, formatLocal } from "@/domain/time";
import { getActiveTimer, getGame, getPlaythrough } from "@/features/games/queries";
import { uk } from "@/i18n/uk";
import { SessionsPanel } from "../../SessionsPanel";
import { PlaythroughTitle } from "./PlaythroughTitle";
import { PlaythroughControls } from "./PlaythroughControls";

export default async function PlaythroughPage({ params }: { params: Promise<{ id: string; pid: string }> }) {
  const { id, pid } = await params;
  const [{ game, playthrough, index, sessions, stats }, full, timer] = await Promise.all([getPlaythrough(id, pid), getGame(id), getActiveTimer()]);
  const primary = effectivePrimary(
    full.playthroughs.map((p) => ({ id: p.id, status: p.status, totalSeconds: full.playthroughSeconds[p.id] ?? 0, createdAt: p.created_at })),
    full.primaryExplicitId,
  );
  const label = playthrough.name ?? `${uk.game.unnamedPlaythrough} ${index + 1}`;
  const average = stats.sessionsCount > 0 ? stats.totalSeconds / stats.sessionsCount : 0;
  const period =
    stats.firstStartedAt && stats.lastEndedAt
      ? `${formatLocal(stats.firstStartedAt).slice(0, 10)} – ${formatLocal(stats.lastEndedAt).slice(0, 10)}`
      : uk.playthrough.noPeriod;

  return (
    <main className="flex flex-col gap-6">
      <Link href={`/games/${game.id}`} className="text-accent">← {uk.playthrough.back}</Link>
      <header>
        <p className="text-muted">{game.title}</p>
        <PlaythroughTitle id={playthrough.id} label={label} name={playthrough.name ?? ""} />
      </header>

      <section className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5" aria-label="Статистика проходження">
        <Tile label={uk.playthrough.hours} value={formatDuration(stats.totalSeconds)} />
        <Tile label={uk.playthrough.sessions} value={String(stats.sessionsCount)} />
        <Tile label={uk.playthrough.average} value={formatDuration(average)} />
        <Tile label={uk.playthrough.longest} value={formatDuration(stats.longestSeconds)} />
        <Tile label={uk.playthrough.period} value={period} small />
      </section>

      <PlaythroughControls
        key={`${playthrough.status}-${playthrough.completed_at ?? ""}-${full.primaryExplicitId ?? ""}`}
        gameId={game.id}
        playthroughId={playthrough.id}
        status={playthrough.status}
        explicitPrimary={game.primary_playthrough_id === playthrough.id}
        effectivePrimary={primary?.id === playthrough.id}
        note={playthrough.note ?? ""}
        platform={playthrough.platform}
        completedDay={playthrough.completed_at ? dateToLocal(new Date(playthrough.completed_at)).slice(0, 10) : null}
        today={dateToLocal(new Date()).slice(0, 10)}
      />

      <SessionsPanel
        mode="playthrough"
        timerRunning={!!timer}
        gameId={game.id}
        primaryId={primary?.id ?? null}
        hasExplicitPrimary={!!full.primaryExplicitId}
        playthroughs={[{ id: playthrough.id, label, status: playthrough.status, totalSeconds: stats.totalSeconds }]}
        sessions={sessions}
      />
    </main>
  );
}

function Tile({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-card bg-surface p-3">
      <div className={`num font-semibold ${small ? "text-sm" : "text-xl"}`}>{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
