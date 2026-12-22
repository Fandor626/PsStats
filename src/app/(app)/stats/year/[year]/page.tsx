import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Bar } from "@/components/Bar";
import { formatDuration } from "@/domain/time";
import { getYearSummary } from "@/features/stats/extra";
import { uk } from "@/i18n/uk";
import { monthLabel } from "../../diff-text";

export default async function YearPage({ params }: { params: Promise<{ year: string }> }) {
  const { year: raw } = await params;
  const year = Number(raw);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) notFound();
  const y = await getYearSummary(year);
  const max = Math.max(...y.top.map((t) => t.seconds), 1);

  return (
    <main className="flex flex-col gap-6">
      <BackLink fallback="/stats">{uk.stats.back}</BackLink>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[28px] font-bold">{uk.stats.yearTitle(year)}</h1>
        <nav aria-label={uk.stats.yearNav} className="flex gap-1">
          <Link href={`/stats/year/${year - 1}`} className="btn min-h-11" aria-label={`${year - 1}`}>‹ {year - 1}</Link>
          {year < new Date().getFullYear() && (
            <Link href={`/stats/year/${year + 1}`} className="btn min-h-11" aria-label={`${year + 1}`}>{year + 1} ›</Link>
          )}
        </nav>
      </div>

      {y.sessionsCount === 0 ? (
        <p className="text-muted">{uk.stats.noYear}</p>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            <Tile label={uk.stats.totalHours} value={formatDuration(y.totalSeconds)} />
            <Tile label={uk.stats.sessions} value={String(y.sessionsCount)} />
            <Tile label={uk.stats.gamesPlayed} value={String(y.gamesPlayed)} />
            <Tile label={uk.stats.completedInYear} value={String(y.completed)} />
          </section>

          {y.bestMonth && (
            <p className="rounded-card bg-surface p-3">
              {uk.stats.bestMonth}: <span className="font-semibold">{monthLabel(y.bestMonth.month)}</span>{" "}
              <span className="num text-muted">({formatDuration(y.bestMonth.seconds)})</span>
            </p>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">{uk.stats.yearTopGames}</h2>
            <ul className="grid gap-2 lg:grid-cols-2">
              {y.top.map((t) => (
                <li key={t.id}>
                  <Link href={`/stats/games/${t.id}`} className="flex flex-col gap-1 rounded-card bg-surface p-3">
                    <span className="flex justify-between gap-2"><span className="font-semibold">{t.title}</span><span className="num text-muted">{formatDuration(t.seconds)}</span></span>
                    <Bar value={t.seconds} max={max} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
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
