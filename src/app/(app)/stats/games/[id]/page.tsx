import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Bar } from "@/components/Bar";
import { diffToStory } from "@/domain/primary";
import { formatDuration, formatLocal } from "@/domain/time";
import { getGameStats } from "@/features/stats/queries";
import { uk } from "@/i18n/uk";
import { DiffText } from "../../diff-text";

export default async function GameStatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = await getGameStats(id);
  if (!g) notFound();
  const maxPt = Math.max(...g.playthroughs.map((p) => p.seconds), 1);
  const diff = g.primary ? diffToStory(g.primary.seconds, g.storyHours) : null;
  const period =
    g.firstStartedAt && g.lastEndedAt ? `${formatLocal(g.firstStartedAt).slice(0, 10)} – ${formatLocal(g.lastEndedAt).slice(0, 10)}` : "—";

  return (
    <main className="flex flex-col gap-6">
      <BackLink fallback="/stats">{uk.stats.back}</BackLink>
      <header>
        <p className="text-muted">{uk.stats.gameStats}</p>
        <h1 className="text-[28px] font-bold leading-tight">{g.title}</h1>
        <Link href={`/games/${g.id}`} className="mt-1 inline-block text-accent">{uk.stats.openCard} ›</Link>
      </header>

      <section className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3 lg:grid-cols-6">
        <Tile label={uk.stats.totalHours} value={formatDuration(g.totalSeconds)} />
        <Tile label={uk.stats.sessions} value={String(g.sessionsCount)} />
        <Tile label={uk.stats.average} value={formatDuration(g.avgSeconds)} />
        <Tile label={uk.stats.longest} value={formatDuration(g.longestSeconds)} />
        <Tile label={uk.stats.period} value={period} small />
        <Tile label={uk.stats.playthroughs} value={String(g.playthroughsCount)} />
      </section>

      <section className="flex flex-col gap-1 rounded-card bg-surface p-3">
        <h2 className="text-xl font-semibold">{uk.stats.comparison}</h2>
        {g.primary ? (
          <>
            <p className="num">{uk.stats.primary}: {formatDuration(g.primary.seconds)}
              {g.storyHours !== null && <> · {uk.stats.story}: {g.storyHours} {uk.library.hours}</>}</p>
            {diff !== null && <p className="num"><DiffText seconds={diff} /></p>}
          </>
        ) : (
          <p className="text-muted">{uk.stats.noPrimary}</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">{uk.stats.playthroughs}</h2>
        <ul className="flex flex-col gap-2">
          {g.playthroughs.map((p) => (
            <li key={p.id}>
              <Link href={`/games/${g.id}/playthroughs/${p.id}`} className="flex flex-col gap-1 rounded-card bg-surface p-3">
                <span className="flex justify-between gap-2">
                  <span>{p.label} · <span className="text-muted">{uk.library.status[p.status]}</span>{g.primary?.id === p.id && <span className="text-star"> ★</span>}</span>
                  <span className="num">{formatDuration(p.seconds)}</span>
                </span>
                <Bar value={p.seconds} max={maxPt} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">{uk.stats.allSessions}</h2>
        {g.sessions.length === 0 ? (
          <p className="text-muted">{uk.session.noSessions}</p>
        ) : (
          <ul className="flex flex-col">
            {g.sessions.map((s) => (
              <li key={s.id} className="flex flex-col gap-0.5 border-t border-surface-2 py-2">
                <span className="num flex justify-between gap-2">
                  <span>{formatLocal(s.startedAt)}</span>
                  <span className="font-semibold">{formatDuration(s.seconds)}</span>
                </span>
                <span className="text-sm text-muted">{s.label}{s.comment ? ` · ${s.comment}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>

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
