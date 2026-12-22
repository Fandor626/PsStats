import Link from "next/link";
import { Cover } from "@/features/games/Cover";
import { listGames } from "@/features/games/queries";
import { weeksToFinish } from "@/domain/forecast";
import { formatDuration } from "@/domain/time";
import { requireUser } from "@/server/supabase";
import { uk } from "@/i18n/uk";

export const metadata = { title: uk.next.title };

/** F8: планувальник беклогу. «Що зіграти далі» з урахуванням скільки годин на тиждень є в користувача. */
export default async function NextPage({ searchParams }: { searchParams: Promise<{ h?: string }> }) {
  const sp = await searchParams;
  const perWeek = Math.min(80, Math.max(1, Number(sp.h) || 7));
  const { supabase } = await requireUser();
  const [games, { data: meta }] = await Promise.all([
    listGames("", "title", "all", "all"),
    supabase.from("games").select("id,story_hours,shelf"),
  ]);
  const m = new Map((meta ?? []).map((g) => [g.id as string, { story: g.story_hours === null ? null : Number(g.story_hours), shelf: g.shelf as string }]));

  const items = games
    .map((g) => {
      const info = m.get(g.id);
      const latest = [...g.playthroughs].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
      const inProgress = latest?.status === "in_progress" && g.totalSeconds > 0;
      const candidate = inProgress || (info?.shelf === "backlog") || (info?.shelf === "library" && g.totalSeconds === 0 && latest?.status !== "completed");
      const remaining = info?.story != null ? Math.max(0, info.story - g.totalSeconds / 3600) : null;
      return { g, inProgress, candidate, remaining, shelf: info?.shelf };
    })
    .filter((x) => x.candidate && x.g.playthroughs.every((p) => p.status !== "completed" || x.inProgress))
    // Спершу розпочаті (менше лишилось - вище), далі беклог від найкоротших; без тривалості в кінці.
    .sort((a, b) => {
      if (a.inProgress !== b.inProgress) return a.inProgress ? -1 : 1;
      if (a.remaining === null) return 1;
      if (b.remaining === null) return -1;
      return a.remaining - b.remaining;
    });

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-[28px] font-bold">{uk.next.title}</h1>
      <form className="flex flex-wrap items-center gap-2" method="get">
        <label htmlFor="h" className="text-muted">{uk.next.hoursLabel}</label>
        <input id="h" name="h" type="number" min={1} max={80} defaultValue={perWeek} className="field w-24" inputMode="numeric" />
        <button className="btn">{uk.next.apply}</button>
      </form>

      {items.length === 0 ? (
        <div className="rounded-card bg-surface p-6 text-center text-muted">{uk.next.empty}</div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map(({ g, inProgress, remaining }) => {
            const weeks = remaining !== null ? weeksToFinish(remaining, perWeek) : null;
            return (
              <li key={g.id}>
                <Link href={`/games/${g.id}`} className="flex items-center gap-3 rounded-card bg-surface p-3 hover:bg-surface-2">
                  <Cover title={g.title} url={g.coverUrl} className="aspect-[3/4] w-12 shrink-0 rounded-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{g.title}</span>
                    <span className="num text-sm text-muted">
                      {inProgress ? uk.library.status.in_progress : uk.next.notStarted}
                      {g.totalSeconds > 0 && ` · ${formatDuration(g.totalSeconds)}`}
                    </span>
                  </span>
                  <span className="num text-right text-sm">
                    {remaining === null ? (
                      <span className="text-muted">{uk.next.noStory}</span>
                    ) : (
                      <>
                        <span className="block font-semibold">{remaining.toFixed(1)} {uk.library.hours}</span>
                        <span className="text-muted">≈ {weeks! < 1 ? "<1" : Math.ceil(weeks!)} {uk.next.weeks}</span>
                      </>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
