import { dateToLocal } from "@/domain/time";
import { requireUser } from "@/server/supabase";

/** Дані для блоку «Сьогодні»: години за сьогодні й 7 днів, мета місяця. */
export async function getTodayData() {
  const { supabase } = await requireUser();
  const today = dateToLocal(new Date()).slice(0, 10);
  const weekAgo = dateToLocal(new Date(Date.now() - 6 * 86400_000)).slice(0, 10);
  const month = today.slice(0, 7);
  const [daily, settings, monthly] = await Promise.all([
    supabase.from("daily_totals").select("day,total_seconds").gte("day", weekAgo),
    supabase.from("settings").select("monthly_goal_hours").maybeSingle(),
    supabase.from("monthly_totals").select("total_seconds").eq("month", month).maybeSingle(),
  ]);
  const rows = daily.data ?? [];
  const todaySeconds = Number(rows.find((r) => r.day === today)?.total_seconds ?? 0);
  const weekSeconds = rows.reduce((a, r) => a + Number(r.total_seconds ?? 0), 0);
  const goal = settings.data?.monthly_goal_hours;
  return {
    todaySeconds,
    weekSeconds,
    monthSeconds: Number(monthly.data?.total_seconds ?? 0),
    goalHours: goal === null || goal === undefined ? null : Number(goal),
  };
}
