import { notFound } from "next/navigation";
import { requireUser } from "@/server/supabase";
import type { Game, LibraryGame, Playthrough } from "./types";

export type LibrarySort = "recent" | "title" | "rating";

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

export async function listGames(q: string, sort: LibrarySort): Promise<LibraryGame[]> {
  const { supabase } = await requireUser();
  let query = supabase
    .from("games")
    .select("id,title,rating,cover_path,cover_url,created_at,playthroughs(status,created_at)");

  const term = q.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
  if (term) query = query.ilike("title", `%${term}%`);

  if (sort === "title") query = query.order("title", { ascending: true });
  else if (sort === "rating")
    query = query.order("rating", { ascending: false, nullsFirst: false });
  else query = query.order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Omit<LibraryGame, "coverUrl">[];
  const urls = await signCovers(supabase, rows.map((r) => r.cover_path));
  return rows.map((r) => ({
    ...r,
    // Власне завантажене фото має перевагу над посиланням із RAWG.
    coverUrl: (r.cover_path ? urls.get(r.cover_path) : null) ?? r.cover_url ?? null,
  }));
}

export async function getGame(id: string) {
  const { supabase } = await requireUser();
  const { data: game } = await supabase.from("games").select("*").eq("id", id).maybeSingle();
  if (!game) notFound();
  const { data: playthroughs } = await supabase
    .from("playthroughs")
    .select("*")
    .eq("game_id", id)
    .order("created_at", { ascending: true });
  const urls = await signCovers(supabase, [game.cover_path]);
  return {
    game: game as Game,
    playthroughs: (playthroughs ?? []) as Playthrough[],
    coverUrl: (game.cover_path ? urls.get(game.cover_path) : null) ?? game.cover_url ?? null,
  };
}
