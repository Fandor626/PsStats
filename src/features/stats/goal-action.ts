"use server";

import { revalidatePath } from "next/cache";
import { uk } from "@/i18n/uk";
import { requireUser } from "@/server/supabase";

export type GoalResult = { error: string } | { ok: true };

/** Місячна ціль у годинах; порожнє значення прибирає ціль. */
export async function saveMonthlyGoal(raw: string): Promise<GoalResult> {
  const text = raw.trim().replace(",", ".");
  const hours = text === "" ? null : Number(text);
  if (hours !== null && (!Number.isFinite(hours) || hours <= 0 || hours > 744)) return { error: uk.goal.invalid };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("settings").upsert({ monthly_goal_hours: hours });
  if (error) return { error: uk.goal.failed };
  revalidatePath("/stats");
  revalidatePath("/settings");
  return { ok: true };
}
