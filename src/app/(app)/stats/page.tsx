import Link from "next/link";
import { Bar } from "@/components/Bar";
import { diffToStory } from "@/domain/primary";
import { formatDuration } from "@/domain/time";
import { getExtraStats } from "@/features/stats/extra";
import { Heatmap } from "@/features/stats/Heatmap";
import { getOverallStats } from "@/features/stats/queries";
import { uk } from "@/i18n/uk";
import { DiffText, monthLabel } from "./diff-text";

export const metadata = { title: uk.stats.title };

const TABS = ["overview", "games", "time", "breakdown"] as const;
type Tab = (typeof TABS)[number];

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const sp = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as Tab) : "overview";
  const [s, x] = await Promise.all([getOverallStats(), getExtraStats()]);
  if (s.gamesCount === 0 || s.sessionsCount === 0) {
    return (
      <main className="flex flex-col gap-4">
        <h1 className="text-[28px] font-bold">{uk.stats.title}</h1>
        <p className="text-muted">{uk.stats.empty}</p>
      </main>
    );
  }
  const maxGame = Math.max(...s.games.map((g) => g.totalSeconds), 1);
  const months = [...s.months].reverse(); // від старішого до новішого
  const maxMonth = Math.max(...months.map((m) => m.seconds), 1);
  // N7: план проти факту: лише ігри з відомою тривалістю сюжету й часом основного проходження,
  // від найбільшого відхилення (у відсотках) до найменшого.
  const compared = s.games
    .filter((g) => g.primary && g.storyHours && g.storyHours > 0 && g.primary.seconds > 0)
    .map((g) => ({ ...g, ratio: g.primary!.seconds / 3600 / g.storyHours! }))
    .sort((a, b) => Math.abs(b.ratio - 1) - Math.abs(a.ratio - 1));
  const planSum = compared.reduce((a, g) => a + g.storyHours!, 0);
  const factSum = compared.reduce((a, g) => a + g.primary!.seconds / 3600, 0);

  return (
    <main className="flex flex-col gap-8">
      <h1 className="text-[28px] font-bold">{uk.stats.title}</h1>
      <nav aria-label={uk.stats.tabsLabel} className="-mt-4 flex gap-1 overflow-x-auto rounded-field bg-surface-2 p-1">
        {TABS.map((t) => (
          <Link
            key={t}
            href={t === "overview" ? "/stats" : `/stats?tab=${t}`}
            aria-current={tab === t ? "page" : undefined}
            replace
            className={`flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-field px-3 text-sm font-semibold ${tab === t ? "bg-accent-strong text-white" : "text-muted hover:text-text"}`}
          >
            {uk.stats.tabs[t]}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <>
      <section className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
        <Tile label={uk.stats.totalHours} value={formatDuration(s.totalSeconds)} />
        <Tile label={uk.stats.games} value={String(s.gamesCount)} />
        <Tile label={uk.stats.sessions} value={String(s.sessionsCount)} />
        <Tile label={uk.stats.monthsInRow} value={String(s.monthsInRow)} />
      </section>
      <section className="grid grid-cols-3 gap-2 text-center">
        <Tile label={uk.stats.streakCurrent} value={`${x.currentStreak} ${uk.stats.days}`} />
        <Tile label={uk.stats.streakLongest} value={`${x.longestStreak} ${uk.stats.days}`} />
        <Tile label={uk.stats.completion} value={String(x.completedGames)} />
      </section>
      <p className="-mt-6 text-sm text-muted">{uk.stats.completionOf(x.completedCount, x.playthroughsCount)}</p>
      {x.goalHours !== null && (
        <section className="flex flex-col gap-2 rounded-card bg-surface p-3">
          <div className="flex justify-between gap-2">
            <span className="font-semibold">{uk.goal.progress}</span>
            <span className="num text-muted">{formatDuration(x.monthSeconds)} / {x.goalHours} {uk.library.hours}</span>
          </div>
          <Bar value={x.monthSeconds} max={x.goalHours * 3600} className={x.monthSeconds >= x.goalHours * 3600 ? "bg-success" : "bg-accent"} />
          <p className="text-sm text-muted">
            {x.monthSeconds >= x.goalHours * 3600 ? uk.goal.reached : `${uk.goal.left} ${formatDuration(x.goalHours * 3600 - x.monthSeconds)}`}
          </p>
        </section>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{uk.stats.heatmap}</h2>
        <Heatmap days={x.days} />
      </section>
      {x.years.length > 0 && (
        <p>
          {x.years.map((y) => (
            <Link key={y} href={`/stats/year/${y}`} className="btn mr-2 mb-2 text-accent">{uk.stats.yearTitle(y)}</Link>
          ))}
        </p>
      )}
        </>
      )}
      {tab === "games" && (
        <>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{uk.stats.topGames}</h2>
        <ul className="flex flex-col gap-2">
          {s.games.filter((g) => g.totalSeconds > 0).map((g) => (
            <li key={g.id}>
              <Link href={`/stats/games/${g.id}`} className="flex flex-col gap-1 rounded-card bg-surface p-3">
                <span className="flex justify-between gap-2">
                  <span className="font-semibold">{g.title}</span>
                  <span className="num text-muted">{formatDuration(g.totalSeconds)}</span>
                </span>
                <Bar value={g.totalSeconds} max={maxGame} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {compared.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{uk.stats.comparison}</h2>
          <p className="text-sm text-muted">{uk.stats.planFactSummary(compared.length, planSum, factSum)}</p>
          <ul className="flex flex-col gap-2">
            {compared.map((g) => {
              const diff = diffToStory(g.primary!.seconds, g.storyHours);
              const pct = Math.round((g.ratio - 1) * 100);
              return (
                <li key={g.id} className="flex flex-col gap-1 rounded-card bg-surface p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <Link href={`/stats/games/${g.id}`} className="font-semibold">{g.title}</Link>
                    <span className={`num text-sm font-semibold ${pct > 10 ? "text-warn" : pct < -10 ? "text-success" : "text-muted"}`}>
                      {pct > 0 ? "+" : ""}{pct}%
                    </span>
                  </div>
                  <Bar value={Math.min(g.ratio, 2)} max={2} className={g.ratio > 1.1 ? "bg-warn" : "bg-accent"} />
                  <p className="num text-sm text-muted">
                    {uk.stats.primary}: {formatDuration(g.primary!.seconds)} · {uk.stats.story}: {g.storyHours} {uk.library.hours}
                  </p>
                  {diff !== null && <p className="num text-sm"><DiffText seconds={diff} /></p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">{uk.stats.history}</h2>
        {s.games.map((g) => (
          <details key={g.id} className="rounded-card bg-surface">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 p-3">
              <span className="font-semibold">{g.title}</span>
              <span className="num text-sm text-muted">{g.playthroughs.length}</span>
            </summary>
            <ul className="flex flex-col border-t border-surface-2">
              {g.playthroughs.map((p) => (
                <li key={p.id} className="flex justify-between gap-2 p-3">
                  <span>{p.label} · <span className="text-muted">{uk.library.status[p.status]}</span></span>
                  <span className="num">{formatDuration(p.seconds)}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>
        </>
      )}
      {tab === "time" && (
        <>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{uk.stats.weekdays}</h2>
        <ul className="flex flex-col gap-2">
          {x.byWeekday.map((w) => (
            <li key={w.weekday} className="flex items-center gap-3">
              <span className="w-8 text-muted">{uk.stats.weekdayNames[w.weekday - 1]}</span>
              <div className="flex-1"><Bar value={w.seconds} max={Math.max(...x.byWeekday.map((d) => d.seconds), 1)} /></div>
              <span className="num w-20 text-right text-sm text-muted">{formatDuration(w.seconds)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{uk.stats.hours}</h2>
        <div className="flex h-28 items-end gap-0.5" role="img" aria-label={uk.stats.hours}>
          {x.byHour.map((h) => (
            <div key={h.hour} className="flex-1 rounded-t-sm bg-accent" title={`${h.hour}:00 · ${formatDuration(h.seconds)}`}
              style={{ height: `${Math.max(h.seconds > 0 ? 4 : 0, Math.round((h.seconds / Math.max(...x.byHour.map((b) => b.seconds), 1)) * 100))}%` }} />
          ))}
        </div>
        <div className="num flex justify-between text-xs text-muted"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{uk.stats.byMonth}</h2>
        <ul className="flex flex-col gap-2">
          {months.map((m) => (
            <li key={m.month} className="flex flex-col gap-1">
              <span className="flex justify-between"><span>{monthLabel(m.month)}</span><span className="num text-muted">{formatDuration(m.seconds)}</span></span>
              <Bar value={m.seconds} max={maxMonth} className="bg-success" />
            </li>
          ))}
        </ul>
      </section>
        </>
      )}
      {tab === "breakdown" && (
        <>
      {x.genres.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{uk.stats.genres}</h2>
          <ul className="flex flex-col gap-2">
            {x.genres.map((g) => (
              <li key={g.genre} className="flex flex-col gap-1">
                <span className="flex justify-between"><span>{g.genre}</span><span className="num text-muted">{formatDuration(g.seconds)}</span></span>
                <Bar value={g.seconds} max={Math.max(...x.genres.map((q) => q.seconds), 1)} className="bg-fav" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {x.platforms.length > 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{uk.platform.byPlatform}</h2>
          <ul className="flex flex-col gap-2">
            {x.platforms.map((p) => (
              <li key={p.platform} className="flex flex-col gap-1">
                <span className="flex justify-between"><span>{uk.platform[p.platform as keyof typeof uk.platform] as string}</span><span className="num text-muted">{formatDuration(p.seconds)}</span></span>
                <Bar value={p.seconds} max={Math.max(...x.platforms.map((q) => q.seconds), 1)} className="bg-accent" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {x.pricedGames > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{uk.price.spent}</h2>
          <p className="num text-2xl font-semibold">{Math.round(x.spentUah).toLocaleString("uk-UA")} ₴</p>
          {x.costRanking.length > 0 && (
            <>
              <h3 className="text-muted">{uk.price.ranking}</h3>
              <ul className="flex flex-col gap-1">
                {x.costRanking.slice(0, 10).map((c) => (
                  <li key={c.gameId} className="flex justify-between">
                    <Link href={`/games/${c.gameId}`} className="text-accent">{c.title}</Link>
                    <span className="num text-muted">{c.perHour.toLocaleString("uk-UA")} {uk.price.perHourShort}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

          {x.ratings.count > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold">{uk.stats.ratings}</h2>
              <p className="num text-muted">{uk.stats.ratingAvg}: <span className="text-text font-semibold">{x.ratings.avg.toFixed(1)}</span> ★ · {x.ratings.count} {uk.stats.rated}</p>
              <ul className="flex flex-col gap-2">
                {[5, 4, 3, 2, 1].map((n) => (
                  <li key={n} className="flex flex-col gap-1">
                    <span className="flex justify-between"><span aria-label={uk.game.stars(n)}>{n} ★</span><span className="num text-muted">{x.ratings.dist[n - 1]}</span></span>
                    <Bar value={x.ratings.dist[n - 1]} max={Math.max(...x.ratings.dist, 1)} className="bg-star" />
                  </li>
                ))}
                {x.ratings.fav > 0 && (
                  <li className="flex justify-between text-fav"><span>♥ {uk.game.favorite}</span><span className="num">{x.ratings.fav}</span></li>
                )}
              </ul>
            </section>
          )}
        </>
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
