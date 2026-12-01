import { requireUser } from "@/server/supabase";

const num = (v: unknown) => Number(v ?? 0);

export async function getOverallStats() {
  const { supabase } = await requireUser();
  const [overall, streak, months, games, totals, primaries, playthroughs, pts] = await Promise.all([
    supabase.from("overall_stats").select("*").maybeSingle(),
    supabase.from("activity_streak").select("months_in_row").maybeSingle(),
    supabase.from("monthly_totals").select("month,total_seconds,sessions_count").order("month", { ascending: false }).limit(12),
    supabase.from("games").select("id,title,story_hours"),
    supabase.from("game_totals").select("game_id,total_seconds"),
    supabase.from("game_primary").select("game_id,playthrough_id,total_seconds,explicit"),
    supabase.from("playthroughs").select("id,game_id,name,status,created_at").order("created_at", { ascending: true }),
    supabase.from("playthrough_totals").select("playthrough_id,total_seconds"),
  ]);

  const secs = new Map((totals.data ?? []).map((t) => [t.game_id as string, num(t.total_seconds)]));
  const primary = new Map((primaries.data ?? []).map((p) => [p.game_id as string, { seconds: num(p.total_seconds), explicit: !!p.explicit }]));
  const ptSecs = new Map((pts.data ?? []).map((t) => [t.playthrough_id as string, num(t.total_seconds)]));

  const rows = (games.data ?? [])
    .map((g) => ({
      id: g.id as string,
      title: g.title as string,
      storyHours: g.story_hours === null ? null : Number(g.story_hours),
      totalSeconds: secs.get(g.id as string) ?? 0,
      primary: primary.get(g.id as string) ?? null,
      playthroughs: (playthroughs.data ?? [])
        .filter((p) => p.game_id === g.id)
        .map((p, i) => ({ id: p.id as string, label: (p.name as string | null) ?? `Проходження ${i + 1}`, status: p.status as "in_progress" | "completed" | "abandoned", seconds: ptSecs.get(p.id as string) ?? 0 })),
    }))
    .sort((a, b) => b.totalSeconds - a.totalSeconds);

  return {
    gamesCount: num(overall.data?.games_count),
    sessionsCount: num(overall.data?.sessions_count),
    totalSeconds: num(overall.data?.total_seconds),
    monthsInRow: num(streak.data?.months_in_row),
    months: (months.data ?? []).map((m) => ({ month: m.month as string, seconds: num(m.total_seconds), sessions: num(m.sessions_count) })),
    games: rows,
  };
}

export async function getGameStats(gameId: string) {
  const { supabase } = await requireUser();
  const { data: game } = await supabase.from("games").select("id,title,story_hours").eq("id", gameId).maybeSingle();
  if (!game) return null;
  const [stats, primary, pts, ptTotals, sessions] = await Promise.all([
    supabase.from("game_stats").select("*").eq("game_id", gameId).maybeSingle(),
    supabase.from("game_primary").select("playthrough_id,total_seconds,explicit").eq("game_id", gameId).maybeSingle(),
    supabase.from("playthroughs").select("id,name,status,created_at").eq("game_id", gameId).order("created_at", { ascending: true }),
    supabase.from("playthrough_totals").select("playthrough_id,total_seconds,sessions_count").eq("game_id", gameId),
    supabase
      .from("sessions")
      .select("id,playthrough_id,started_at,ended_at,duration_seconds,comment,playthroughs!inner(game_id)")
      .eq("playthroughs.game_id", gameId)
      .order("started_at", { ascending: false }),
  ]);
  const totals = new Map((ptTotals.data ?? []).map((t) => [t.playthrough_id as string, { seconds: num(t.total_seconds), count: num(t.sessions_count) }]));
  const labels = new Map<string, string>();
  const playthroughs = (pts.data ?? []).map((p, i) => {
    const label = (p.name as string | null) ?? `Проходження ${i + 1}`;
    labels.set(p.id as string, label);
    return { id: p.id as string, label, status: p.status as "in_progress" | "completed" | "abandoned", seconds: totals.get(p.id as string)?.seconds ?? 0, sessions: totals.get(p.id as string)?.count ?? 0 };
  });
  return {
    id: game.id as string,
    title: game.title as string,
    storyHours: game.story_hours === null ? null : Number(game.story_hours),
    totalSeconds: num(stats.data?.total_seconds),
    sessionsCount: num(stats.data?.sessions_count),
    avgSeconds: num(stats.data?.avg_seconds),
    longestSeconds: num(stats.data?.longest_seconds),
    firstStartedAt: (stats.data?.first_started_at as string | null) ?? null,
    lastEndedAt: (stats.data?.last_ended_at as string | null) ?? null,
    playthroughsCount: num(stats.data?.playthroughs_count),
    primary: primary.data ? { id: primary.data.playthrough_id as string, seconds: num(primary.data.total_seconds), explicit: !!primary.data.explicit } : null,
    playthroughs,
    sessions: (sessions.data ?? []).map((s) => ({
      id: s.id as string,
      label: labels.get(s.playthrough_id as string) ?? "",
      startedAt: s.started_at as string,
      endedAt: s.ended_at as string,
      seconds: num(s.duration_seconds),
      comment: (s.comment as string | null) ?? null,
    })),
  };
}
