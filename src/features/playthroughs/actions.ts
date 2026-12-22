"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dateToLocal, localToDate } from "@/domain/time";
import { uk } from "@/i18n/uk";
import { isPlatform } from "@/features/games/types";
import { requireUser } from "@/server/supabase";

export type PtResult = { error: string } | { ok: true; playthroughId?: string };

const id = z.uuid();
const status = z.enum(["in_progress", "completed", "abandoned"]);
const fail = { error: uk.playthrough.saveFailed } as const;

function refresh(gameId: string, ptId?: string) {
  revalidatePath("/");
  revalidatePath(`/games/${gameId}`);
  if (ptId) revalidatePath(`/games/${gameId}/playthroughs/${ptId}`);
}

/** UJ-3: нове проходження «У процесі»; старі лишаються з поточним станом (INV-1b). */
export async function createPlaythrough(gameId: string): Promise<PtResult> {
  if (!id.safeParse(gameId).success) return fail;
  const { supabase } = await requireUser();
  const { data: game } = await supabase.from("games").select("id").eq("id", gameId).maybeSingle();
  if (!game) return fail;
  // Нове проходження успадковує платформу попереднього (її можна змінити на екрані проходження).
  const { data: last } = await supabase.from("playthroughs").select("platform").eq("game_id", gameId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("playthroughs")
    .insert({ game_id: gameId, status: "in_progress", platform: last?.platform ?? "ps4" })
    .select("id")
    .single();
  if (error || !data) return fail;
  refresh(gameId);
  return { ok: true, playthroughId: data.id };
}

/** Статус ставить лише власник (вимога 2): нічого не позначається автоматично. */
export async function setPlaythroughStatus(playthroughId: string, next: string): Promise<PtResult> {
  const s = status.safeParse(next);
  if (!id.safeParse(playthroughId).success || !s.success) return fail;
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("playthroughs").update({ status: s.data, completed_at: s.data === "completed" ? new Date().toISOString() : null }).eq("id", playthroughId).select("game_id").maybeSingle();
  if (error || !data) return fail;
  refresh(data.game_id, playthroughId);
  return { ok: true };
}

/** Явне основне проходження; null скидає на правило за замовчуванням. */
export async function setPrimaryPlaythrough(gameId: string, playthroughId: string | null): Promise<PtResult> {
  if (!id.safeParse(gameId).success || (playthroughId !== null && !id.safeParse(playthroughId).success)) return fail;
  const { supabase } = await requireUser();
  if (playthroughId) {
    const { data: pt } = await supabase.from("playthroughs").select("id").eq("id", playthroughId).eq("game_id", gameId).maybeSingle();
    if (!pt) return fail;
  }
  const { error } = await supabase.from("games").update({ primary_playthrough_id: playthroughId }).eq("id", gameId);
  if (error) return fail;
  refresh(gameId, playthroughId ?? undefined);
  return { ok: true };
}

/** Нотатка «де зупинився» належить проходженню й не змішується з відгуком про гру. */
export async function savePlaythroughNote(playthroughId: string, note: string): Promise<PtResult> {
  if (!id.safeParse(playthroughId).success || note.length > 5000) return fail;
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("playthroughs")
    .update({ note: note.trim() === "" ? null : note })
    .eq("id", playthroughId)
    .select("game_id")
    .maybeSingle();
  if (error || !data) return fail;
  refresh(data.game_id, playthroughId);
  return { ok: true };
}

export async function renamePlaythrough(playthroughId: string, name: string): Promise<PtResult> {
  const trimmed = name.trim();
  if (!id.safeParse(playthroughId).success || trimmed.length > 60) return fail;
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("playthroughs")
    .update({ name: trimmed === "" ? null : trimmed })
    .eq("id", playthroughId)
    .select("game_id")
    .maybeSingle();
  if (error || !data) return fail;
  refresh(data.game_id, playthroughId);
  return { ok: true };
}

/** Видаляє проходження разом із його сесіями. Єдине проходження гри видалити не можна. */
export async function deletePlaythrough(playthroughId: string): Promise<PtResult> {
  if (!id.safeParse(playthroughId).success) return fail;
  const { supabase } = await requireUser();
  const { data: pt } = await supabase.from("playthroughs").select("id,game_id").eq("id", playthroughId).maybeSingle();
  if (!pt) return fail;
  const { count } = await supabase.from("playthroughs").select("id", { count: "exact", head: true }).eq("game_id", pt.game_id);
  if ((count ?? 0) <= 1) return { error: uk.playthrough.lastOne };
  const { error } = await supabase.from("playthroughs").delete().eq("id", playthroughId);
  if (error) return fail;
  refresh(pt.game_id);
  revalidatePath("/stats");
  return { ok: true };
}

export async function setPlaythroughPlatform(playthroughId: string, platform: string): Promise<PtResult> {
  if (!id.safeParse(playthroughId).success || !isPlatform(platform)) return fail;
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("playthroughs").update({ platform }).eq("id", playthroughId).select("game_id").maybeSingle();
  if (error || !data) return fail;
  refresh(data.game_id, playthroughId);
  revalidatePath("/stats");
  return { ok: true };
}

/** N1: дата завершення (день за Києвом) для вже завершеного проходження. Не може бути в майбутньому. */
export async function setCompletedDate(playthroughId: string, day: string): Promise<PtResult> {
  if (!id.safeParse(playthroughId).success || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail;
  const when = localToDate(`${day}T12:00`);
  if (!when) return fail;
  if (day > dateToLocal(new Date()).slice(0, 10)) return { error: uk.playthrough.dateFuture };
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("playthroughs")
    .update({ completed_at: when.toISOString() })
    .eq("id", playthroughId)
    .eq("status", "completed")
    .select("game_id")
    .maybeSingle();
  if (error || !data) return fail;
  refresh(data.game_id, playthroughId);
  revalidatePath("/stats");
  return { ok: true };
}
