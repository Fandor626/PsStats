import { requireUser } from "@/server/supabase";
import { dateToLocal } from "@/domain/time";

const num = (v: unknown) => Number(v ?? 0);

export async function getExtraStats() {
  const { supabase } = await requireUser();
  const month = dateToLocal(new Date()).slice(0, 7);
  const [daily, streaks, weekdays, hours, genres, completion, settings, monthly, years, platforms, costs, titles, ratingRows] = await Promise.all([
    supabase.from("daily_totals").select("day,total_seconds").order("day", { ascending: false }).limit(400),
    supabase.from("day_streaks").select("longest_days,current_days").maybeSingle(),
    supabase.from("weekday_totals").select("weekday,total_seconds,sessions_count"),
    supabase.from("hour_totals").select("hour,total_seconds,sessions_count"),
    supabase.from("genre_totals").select("genre,total_seconds,games_count").order("total_seconds", { ascending: false }).limit(8),
    supabase.from("completion_stats").select("*").maybeSingle(),
    supabase.from("settings").select("monthly_goal_hours").maybeSingle(),
    supabase.from("monthly_totals").select("total_seconds").eq("month", month).maybeSingle(),
    supabase.from("yearly_summary").select("year").order("year", { ascending: false }),
    supabase.from("platform_totals").select("platform,total_seconds,games_count").order("total_seconds", { ascending: false }),
    supabase.from("game_costs").select("game_id,price_uah,cost_per_hour_uah").not("price_uah", "is", null),
    supabase.from("games").select("id,title"),
    supabase.from("games").select("rating").not("rating", "is", null),
  ]);

  const titleOf = new Map((titles.data ?? []).map((t) => [t.id as string, t.title as string]));
  const costRows = costs.data ?? [];
  const spentUah = costRows.reduce((a, c) => a + num(c.price_uah), 0);
  const costRanking = costRows
    .filter((c) => c.cost_per_hour_uah !== null)
    .map((c) => ({ gameId: c.game_id as string, title: titleOf.get(c.game_id as string) ?? "", perHour: num(c.cost_per_hour_uah) }))
    .sort((a, b) => a.perHour - b.perHour);

  // Улюблена гра (6) у середній рахується як 5 зірок; розподіл показує ♥ окремо.
  const dist = [0, 0, 0, 0, 0];
  let fav = 0;
  let sum = 0;
  const rated = ratingRows.data ?? [];
  rated.forEach((r) => {
    const v = num(r.rating);
    if (v === 6) { fav += 1; dist[4] += 1; sum += 5; }
    else if (v >= 1 && v <= 5) { dist[v - 1] += 1; sum += v; }
  });

  const byWeekday = Array.from({ length: 7 }, (_, i) => ({ weekday: i + 1, seconds: 0 }));
  (weekdays.data ?? []).forEach((w) => (byWeekday[num(w.weekday) - 1].seconds = num(w.total_seconds)));
  const byHour = Array.from({ length: 24 }, (_, h) => ({ hour: h, seconds: 0 }));
  (hours.data ?? []).forEach((h) => (byHour[num(h.hour)].seconds = num(h.total_seconds)));

  return {
    days: (daily.data ?? []).map((d) => ({ day: d.day as string, seconds: num(d.total_seconds) })),
    currentStreak: num(streaks.data?.current_days),
    longestStreak: num(streaks.data?.longest_days),
    byWeekday,
    byHour,
    genres: (genres.data ?? []).map((g) => ({ genre: g.genre as string, seconds: num(g.total_seconds), games: num(g.games_count) })),
    completedCount: num(completion.data?.completed_count),
    playthroughsCount: num(completion.data?.playthroughs_count),
    completedGames: num(completion.data?.completed_games),
    goalHours: settings.data?.monthly_goal_hours === null || settings.data === null ? null : Number(settings.data?.monthly_goal_hours),
    monthSeconds: num(monthly.data?.total_seconds),
    years: (years.data ?? []).map((y) => num(y.year)),
    platforms: (platforms.data ?? []).filter((p) => num(p.total_seconds) > 0).map((p) => ({ platform: p.platform as string, seconds: num(p.total_seconds), games: num(p.games_count) })),
    spentUah,
    pricedGames: costRows.length,
    costRanking,
    ratings: { count: rated.length, avg: rated.length ? sum / rated.length : 0, dist, fav },
  };
}

export async function getYearSummary(year: number) {
  const { supabase } = await requireUser();
  const [summary, top, completed, months, titles] = await Promise.all([
    supabase.from("yearly_summary").select("*").eq("year", year).maybeSingle(),
    supabase.from("yearly_game_totals").select("game_id,total_seconds").eq("year", year).order("total_seconds", { ascending: false }).limit(5),
    supabase.from("yearly_completed").select("completed_count").eq("year", year).maybeSingle(),
    supabase.from("monthly_totals").select("month,total_seconds").like("month", `${year}-%`).order("total_seconds", { ascending: false }),
    supabase.from("games").select("id,title"),
  ]);
  const name = new Map((titles.data ?? []).map((g) => [g.id as string, g.title as string]));
  return {
    year,
    totalSeconds: num(summary.data?.total_seconds),
    sessionsCount: num(summary.data?.sessions_count),
    gamesPlayed: num(summary.data?.games_played),
    completed: num(completed.data?.completed_count),
    top: (top.data ?? []).map((t) => ({ id: t.game_id as string, title: name.get(t.game_id as string) ?? "", seconds: num(t.total_seconds) })),
    bestMonth: months.data?.[0] ? { month: months.data[0].month as string, seconds: num(months.data[0].total_seconds) } : null,
  };
}
