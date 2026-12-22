import { toCsv } from "@/domain/csv";
import { requireUser } from "@/server/supabase";

export const dynamic = "force-dynamic";

/** F5: CSV-експорт бібліотеки (одна гра — один рядок). */
export async function GET() {
  const { supabase } = await requireUser();
  const [games, totals, primaries] = await Promise.all([
    supabase.from("games").select("id,title,rating,shelf,story_hours,price_uah,released_year,genres,platforms,created_at,playthroughs!game_id(status,created_at)").order("title"),
    supabase.from("game_totals").select("game_id,total_seconds,sessions_count,last_played_at"),
    supabase.from("game_primary").select("game_id,total_seconds"),
  ]);
  if (games.error) return new Response("error", { status: 500 });
  const t = new Map((totals.data ?? []).map((r) => [r.game_id as string, r]));
  const p = new Map((primaries.data ?? []).map((r) => [r.game_id as string, Number(r.total_seconds)]));
  const hours = (s: number | undefined) => (s === undefined ? "" : (s / 3600).toFixed(2));
  const rows = (games.data ?? []).map((g) => {
    const pts = ((g.playthroughs ?? []) as { status: string; created_at: string }[]).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const tot = t.get(g.id as string);
    return [
      g.title,
      g.shelf,
      pts[0]?.status ?? "",
      g.rating === 6 ? "♥" : g.rating ?? "",
      hours(tot ? Number(tot.total_seconds) : 0),
      hours(p.get(g.id as string)),
      g.story_hours ?? "",
      tot?.sessions_count ?? 0,
      tot?.last_played_at ?? "",
      g.price_uah ?? "",
      g.released_year ?? "",
      (g.genres as string[] | null)?.join("; ") ?? "",
      (g.platforms as string[] | null)?.join("; ") ?? "",
      g.created_at,
    ];
  });
  const body = toCsv(
    ["Назва", "Полиця", "Стан", "Оцінка", "Годин всього", "Годин (основне)", "Годин сюжет", "Сесій", "Востаннє грав", "Ціна, грн", "Рік", "Жанри", "Платформи", "Додано"],
    rows,
  );
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="psstats-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
