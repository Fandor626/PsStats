import Link from "next/link";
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
  const games = await listGames(q, sort, status, shelf);
  const timer = await getActiveTimer();

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-[28px] font-bold">{uk.library.title}</h1>

      <form className="flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder={uk.library.searchPlaceholder} aria-label={uk.library.searchPlaceholder} className="field" />
        <select name="sort" defaultValue={sort} aria-label={uk.library.sort} className="field w-auto">
          <option value="recent">{uk.library.sortRecent}</option>
          <option value="played">{uk.library.sortPlayed}</option>
          <option value="title">{uk.library.sortTitle}</option>
          <option value="rating">{uk.library.sortRating}</option>
        </select>
        <select name="status" defaultValue={status} aria-label={uk.library.filterStatus} className="field w-auto">
          <option value="all">{uk.library.filterAll}</option>
          <option value="in_progress">{uk.library.status.in_progress}</option>
          <option value="completed">{uk.library.status.completed}</option>
          <option value="abandoned">{uk.library.status.abandoned}</option>
        </select>
        <select name="shelf" defaultValue={shelf} aria-label={uk.shelf.label} className="field w-auto">
          <option value="all">{uk.shelf.filterAll}</option>
          <option value="library">{uk.shelf.library}</option>
          <option value="backlog">{uk.shelf.backlog}</option>
          <option value="wishlist">{uk.shelf.wishlist}</option>
        </select>
        <button className="btn" type="submit">OK</button>
      </form>

      {games.length === 0 ? (
        <div className="rounded-card bg-surface p-6 text-center">
          <p className="text-xl font-semibold">{q ? uk.library.nothingFound : uk.library.emptyTitle}</p>
          {!q && <p className="mt-2 text-muted">{uk.library.emptyText}</p>}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {games.map((g) => {
            const latest = [...g.playthroughs].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
            return (
              <li key={g.id} className="relative">
                <Link href={`/games/${g.id}`} className="block overflow-hidden rounded-card bg-surface">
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
        className="fixed bottom-20 right-4 z-10 flex size-14 items-center justify-center rounded-full bg-accent text-3xl text-white shadow-lg"
      >
        +
      </Link>
    </main>
  );
}
