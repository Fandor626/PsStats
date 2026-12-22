import Link from "next/link";
import { PlayButton } from "@/components/PlayButton";
import { Bar } from "@/components/Bar";
import { Cover } from "@/features/games/Cover";
import { formatDuration } from "@/domain/time";
import { uk } from "@/i18n/uk";

export type TodayData = { todaySeconds: number; weekSeconds: number; monthSeconds: number; goalHours: number | null };
export type ContinueGame = { id: string; title: string; coverUrl: string | null; playthroughId: string; totalSeconds: number };

/** Головна «Сьогодні»: скільки награно, куди повернутись, прогрес місячної мети. */
export function TodayBlock({ data, items, timerRunning }: { data: TodayData; items: ContinueGame[]; timerRunning: boolean }) {
  const goalSec = data.goalHours ? data.goalHours * 3600 : null;
  return (
    <section aria-label={uk.today.title} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{uk.today.title}</h2>
        <Link href="/next" className="text-sm font-semibold text-accent">{uk.next.link}</Link>
      </div>
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-field bg-surface-2 p-2">
          <div className="num text-lg font-semibold">{formatDuration(data.todaySeconds)}</div>
          <div className="text-xs text-muted">{uk.today.today}</div>
        </div>
        <div className="rounded-field bg-surface-2 p-2">
          <div className="num text-lg font-semibold">{formatDuration(data.weekSeconds)}</div>
          <div className="text-xs text-muted">{uk.today.week}</div>
        </div>
      </div>
      {goalSec && (
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-sm text-muted">
            <span>{uk.today.goal}</span>
            <span className="num">{formatDuration(data.monthSeconds)} / {data.goalHours} {uk.library.hours}</span>
          </div>
          <Bar value={data.monthSeconds} max={goalSec} className={data.monthSeconds >= goalSec ? "bg-success" : "bg-accent"} />
        </div>
      )}
      {items.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-muted">{uk.today.continue}</h3>
          <ul className="grid gap-2 sm:grid-cols-3">
            {items.map((g) => (
              <li key={g.id} className="press flex items-center gap-3 rounded-card bg-surface-2 p-2">
                <Link href={`/games/${g.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Cover title={g.title} url={g.coverUrl} className="aspect-[3/4] w-10 shrink-0 rounded-md" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{g.title}</span>
                    <span className="num text-xs text-muted">{formatDuration(g.totalSeconds)}</span>
                  </span>
                </Link>
                <PlayButton playthroughId={g.playthroughId} disabled={timerRunning} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
