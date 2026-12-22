import Link from "next/link";
import { LibraryFilters } from "./LibraryFilters";
import { TodayBlock } from "./TodayBlock";
import { getTodayData } from "@/features/stats/today";
import { PlayButton } from "@/components/PlayButton";
import { Cover } from "@/features/games/Cover";
import { getActiveTimer, listGames, type LibrarySort, type LibraryStatus } from "@/features/games/queries";
import { Stars } from "@/features/games/Stars";
import { formatDuration } from "@/domain/time";
import { uk } from "@/i18n/uk";

/** Поточне проходження для «Продовжити»: останнє «У процесі», інакше останнє створене. */
function pickPlaythrough(list: { id: string; status: string; created_at: string }[]) {
  const sorted = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (sorted.find((p) => p.status === "in_progress") ?? sorted[0]).id;
}

const statusColor = { in_progress: "text-accent", completed: "text-success", abandoned: "text-muted" } as const;

export const metadata = { title: uk.library.title };

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; status?: string; shelf?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const sort: LibrarySort = sp.sort === "title" || sp.sort === "rating" || sp.sort === "played" ? sp.sort : "recent";
  const status: LibraryStatus = sp.status === "in_progress" || sp.status === "completed" || sp.status === "abandoned" ? sp.status : "all";
  const shelf = sp.shelf === "library" || sp.shelf === "backlog" || sp.shelf === "wishlist" ? sp.shelf : "all";
  const filtered = !!q || status !== "all" || shelf !== "all";
  const [games, timer, today] = await Promise.all([
    listGames(q, sort, status, shelf),
    getActiveTimer(),
    filtered ? Promise.resolve(null) : getTodayData(),
  ]);
  const continueItems = filtered
    ? []
    : games
        .filter((g) => g.lastPlayedAt && g.playthroughs.length > 0)
        .filter((g) => [...g.playthroughs].sort((a, b) => b.created_at.localeCompare(a.created_at))[0].status === "in_progress")
        .sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""))
        .slice(0, 3)
        .map((g) => ({ id: g.id, title: g.title, coverUrl: g.coverUrl, playthroughId: pickPlaythrough(g.playthroughs), totalSeconds: g.totalSeconds }));

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-[28px] font-bold">
        {uk.library.title}
        {games.length > 0 && <span className="num ml-2 text-base font-normal text-muted">{games.length}</span>}
      </h1>

      {today && games.length > 0 && <TodayBlock data={today} items={continueItems} timerRunning={!!timer} />}

      {shelf === "wishlist" && games.length > 0 && (
        <p className="rounded-card border border-line bg-surface p-3 text-sm">
          {uk.shelf.wishTotal(
            games.length,
            games.reduce((a, g) => a + Number(g.price_uah ?? 0), 0),
            games.filter((g) => g.price_uah == null).length,
          )}
        </p>
      )}

      <LibraryFilters />

      {games.length === 0 ? (
        <div className="rounded-card bg-surface p-6 text-center">
          <p className="text-xl font-semibold">{filtered ? uk.library.nothingFound : uk.library.emptyTitle}</p>
          {!filtered && <p className="mt-2 text-muted">{uk.library.emptyText}</p>}
        </div>
      ) : (
        <ul className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {games.map((g) => {
            const latest = [...g.playthroughs].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
            return (
              <li key={g.id} className="relative">
                <Link href={`/games/${g.id}`} className="press block overflow-hidden rounded-card bg-surface hover:bg-surface-2">
                  <Cover title={g.title} url={g.coverUrl} className="aspect-[3/4] w-full" />
                  <div className="flex flex-col gap-1 p-3">
                    <span className="line-clamp-2 font-semibold">{g.title}</span>
                    <span className="num text-sm text-muted">{formatDuration(g.totalSeconds)}</span>
                    <Stars rating={g.rating} />
                    {latest && (
                      <span className={`text-xs font-semibold ${statusColor[latest.status]}`}>
                        {uk.library.status[latest.status]}
                      </span>
                    )}
                  </div>
                </Link>
                {latest && (
                  <div className="absolute right-2 top-2">
                    <PlayButton playthroughId={pickPlaythrough(g.playthroughs)} disabled={!!timer} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href="/games/new"
        aria-label={uk.library.add}
        className="anim-in group fixed bottom-20 right-4 z-10 grid size-14 place-items-center rounded-full bg-accent-strong text-white shadow-lg transition active:scale-90 lg:bottom-6 lg:right-6"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 transition-transform duration-200 group-hover:rotate-90" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </Link>
    </main>
  );
}
