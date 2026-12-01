import Link from "next/link";
import { Cover } from "@/features/games/Cover";
import { listGames, type LibrarySort } from "@/features/games/queries";
import { Stars } from "@/features/games/Stars";
import { formatDuration } from "@/domain/time";
import { uk } from "@/i18n/uk";

const statusColor = { in_progress: "text-accent", completed: "text-success", abandoned: "text-muted" } as const;

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const sort: LibrarySort = sp.sort === "title" || sp.sort === "rating" ? sp.sort : "recent";
  const games = await listGames(q, sort);

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-[28px] font-bold">{uk.library.title}</h1>

      <form className="flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder={uk.library.searchPlaceholder} aria-label={uk.library.searchPlaceholder} className="field" />
        <select name="sort" defaultValue={sort} aria-label={uk.library.sort} className="field w-auto">
          <option value="recent">{uk.library.sortRecent}</option>
          <option value="title">{uk.library.sortTitle}</option>
          <option value="rating">{uk.library.sortRating}</option>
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
              <li key={g.id}>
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
