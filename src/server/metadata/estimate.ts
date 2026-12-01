import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { askStoryHours, geminiModel } from "./gemini";

export type EstimateStatus = "ok" | "cached" | "unavailable" | "limit" | "disabled";
export const DAILY_LIMIT = Number(process.env.GEMINI_DAILY_LIMIT) || 20;

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Кеш → ліміт на добу → модель. Не кидає помилок: збій = порожнє значення (вимога 5). */
export async function estimateStoryHours(
  supabase: SupabaseClient,
  input: { title: string; developer?: string; year?: string | null },
): Promise<{ hours: number | null; status: EstimateStatus }> {
  if (!process.env.GEMINI_API_KEY) return { hours: null, status: "disabled" };
  const key = `${norm(input.title)}|${input.year ?? ""}`;

  const { data: cached } = await supabase.from("ai_estimates").select("hours").eq("key", key).maybeSingle();
  if (cached) return { hours: Number(cached.hours), status: "cached" };

  const { data: allowed, error: quotaError } = await supabase.rpc("consume_ai_quota", { max_calls: DAILY_LIMIT });
  if (quotaError) return { hours: null, status: "unavailable" };
  if (!allowed) return { hours: null, status: "limit" };

  try {
    const hours = await askStoryHours(input);
    if (hours === null) return { hours: null, status: "unavailable" };
    await supabase.from("ai_estimates").upsert({ key, hours, model: geminiModel() });
    return { hours, status: "ok" };
  } catch {
    return { hours: null, status: "unavailable" };
  }
}
