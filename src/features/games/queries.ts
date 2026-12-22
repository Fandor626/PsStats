import { cache } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/supabase";
import type { Game, LibraryGame, Playthrough, Session, Shelf } from "./types";

export type LibrarySort = "recent" | "played" | "title" | "rating";
export type LibraryStatus = "all" | "in_progress" | "completed" | "abandoned";

async function signCovers(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  paths: (string | null)[],
) {
  const real = paths.filter((p): p is string => !!p);
  const map = new Map<string, string>();
  if (real.length === 0) return map;
  const { data } = await supabase.storage.from("covers").createSignedUrls(real, 3600);
  data?.forEach((item) => {
    if (item.path && item.signedUrl) map.set(item.path, item.signedUrl);
  });
  return map;
}

export async function listGames(q: string, sort: LibrarySort, status: LibraryStatus = "all", shelf: Shelf | "all" = "all"): Promise<LibraryGame[]> {
  const { supabase } = await requireUser();
  let query = supabase
    .from("games")
    .select("id,title,rating,cover_path,cover_url,created_at,price_uah,playthroughs!game_id(id,status,created_at)");

  const term = q.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
  if (term) query = query.ilike("title", `%${term}%`);
  if (shelf !== "all") query = query.eq("shelf", shelf);

  if (sort === "title") query = query.order("title", { ascending: true });
  else if (sort === "rating")
    query = query.order("rating", { ascending: false, nullsFirst: false });
  else query = query.order("created_at", { ascending: false });

  // Два незалежні запити — паралельно.
  const [{ data, error }, { data: totals }] = await Promise.all([
    query,
    supabase.from("game_totals").select("game_id,total_seconds,last_played_at"),
  ]);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Omit<LibraryGame, "coverUrl" | "totalSeconds" | "lastPlayedAt">[];
  const secs = new Map((totals ?? []).map((t) => [t.game_id as string, Number(t.total_seconds)]));
  const last = new Map((totals ?? []).map((t) => [t.game_id as string, (t.last_played_at as string | null) ?? null]));
  const urls = await signCovers(supabase, rows.map((r) => r.cover_path));
  const mapped = rows.map((r) => ({
    ...r,
    totalSeconds: secs.get(r.id) ?? 0,
    lastPlayedAt: last.get(r.id) ?? null,
    // Власне завантажене фото має перевагу над посиланням із RAWG.
    coverUrl: (r.cover_path ? urls.get(r.cover_path) : null) ?? r.cover_url ?? null,
  }));

  const filtered =
    status === "all"
      ? mapped
      : mapped.filter((g) => {
          const latest = [...g.playthroughs].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
          return latest?.status === status;
        });

  if (sort === "played") {
    // Спершу найсвіжіше грані; ігри без сесій — після них, за датою додавання.
    filtered.sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? "") || b.created_at.localeCompare(a.created_at));
  }
  return filtered;
}

export const getGame = cache(async (id: string) => {
  const { supabase } = await requireUser();
  // Етап 1: незалежні запити паралельно (раніше — 6 послідовних звернень до бази).
  const [{ data: game }, { data: playthroughs }, { data: ptTotals }, { data: gTotal }] = await Promise.all([
    supabase.from("games").select("*").eq("id", id).maybeSingle(),
    supabase.from("playthroughs").select("*").eq("game_id", id).order("created_at", { ascending: true }),
    supabase.from("playthrough_totals").select("playthrough_id,total_seconds").eq("game_id", id),
    supabase.from("game_totals").select("total_seconds").eq("game_id", id).maybeSingle(),
  ]);
  if (!game) notFound();
  const ids = (playthroughs ?? []).map((p) => p.id);
  // Етап 2: сесії (потрібні id проходжень) і підписані посилання — разом.
  const [{ data: sessions }, urls] = await Promise.all([
    ids.length
      ? supabase.from("sessions").select("id,playthrough_id,started_at,ended_at,duration_seconds,comment").in("playthrough_id", ids).order("started_at", { ascending: false })
      : Promise.resolve({ data: [] as unknown[] }),
    signCovers(supabase, [game.cover_path]),
  ]);
  return {
    game: game as Game,
    sessions: (sessions ?? []) as Session[],
    playthroughSeconds: Object.fromEntries((ptTotals ?? []).map((t) => [t.playthrough_id as string, Number(t.total_seconds)])) as Record<string, number>,
    totalSeconds: Number(gTotal?.total_seconds ?? 0),
    primaryExplicitId: (game.primary_playthrough_id as string | null) ?? null,
    playthroughs: (playthroughs ?? []) as Playthrough[],
    coverUrl: (game.cover_path ? urls.get(game.cover_path) : null) ?? game.cover_url ?? null,
  };
});

export async function getPlaythrough(gameId: string, ptId: string) {
  const { supabase } = await requireUser();
  const [{ data: pt }, { data: game }, { data: all }, { data: sessions }, { data: totals }] = await Promise.all([
    supabase.from("playthroughs").select("*").eq("id", ptId).eq("game_id", gameId).maybeSingle(),
    supabase.from("games").select("id,title,primary_playthrough_id").eq("id", gameId).maybeSingle(),
    supabase.from("playthroughs").select("id,created_at").eq("game_id", gameId).order("created_at", { ascending: true }),
    supabase
      .from("sessions")
      .select("id,playthrough_id,started_at,ended_at,duration_seconds,comment")
      .eq("playthrough_id", ptId)
      .order("started_at", { ascending: false }),
    supabase.from("playthrough_totals").select("*").eq("playthrough_id", ptId).maybeSingle(),
  ]);
  if (!pt || !game) notFound();
  const index = (all ?? []).findIndex((p) => p.id === ptId);
  return {
    game: game as { id: string; title: string; primary_playthrough_id: string | null },
    playthrough: pt as Playthrough,
    index,
    sessions: (sessions ?? []) as Session[],
    stats: {
      totalSeconds: Number(totals?.total_seconds ?? 0),
      sessionsCount: Number(totals?.sessions_count ?? 0),
      longestSeconds: Number(totals?.longest_seconds ?? 0),
      firstStartedAt: (totals?.first_started_at as string | null) ?? null,
      lastEndedAt: (totals?.last_ended_at as string | null) ?? null,
    },
  };
}

export type ActiveTimer = { startedAt: string; pausedAt: string | null; accumulatedSeconds: number; playthroughId: string; gameId: string; gameTitle: string };

/** Запущений таймер (не більше одного); кешується на час запиту. */
export const getActiveTimer = cache(async (): Promise<ActiveTimer | null> => {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("active_timers")
    .select("started_at,paused_at,accumulated_seconds,playthrough_id,playthroughs(game_id,games!game_id(title))")
    .maybeSingle();
  if (!data) return null;
  const pt = data.playthroughs as unknown as { game_id: string; games: { title: string } | null } | null;
  if (!pt) return null;
  return {
    startedAt: data.started_at as string,
    pausedAt: (data.paused_at as string | null) ?? null,
    accumulatedSeconds: Number(data.accumulated_seconds ?? 0),
    playthroughId: data.playthrough_id as string,
    gameId: pt.game_id,
    gameTitle: pt.games?.title ?? "",
  };
});
