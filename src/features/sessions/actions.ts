"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formatDuration, localToDate, resolveSession } from "@/domain/time";
import { uk } from "@/i18n/uk";
import { requireUser } from "@/server/supabase";

// Сервер завжди сам обчислює третю величину й зберігає початок і кінець (AD-2).
const fieldSchema = z.enum(["start", "end", "duration"]);
const inputSchema = z.object({
  playthroughId: z.uuid(),
  given: z.tuple([fieldSchema, fieldSchema]),
  startLocal: z.string().max(20),
  endLocal: z.string().max(20),
  durationMinutes: z.number().finite().nullable(),
  comment: z.string().max(2000),
  clientId: z.uuid().optional(),
});
export type SessionInput = z.input<typeof inputSchema>;
export type SessionResult = { error: string } | { ok: true; message: string };

function resolve(input: z.infer<typeof inputSchema>) {
  return resolveSession({
    given: input.given,
    start: localToDate(input.startLocal),
    end: localToDate(input.endLocal),
    durationSeconds: input.durationMinutes === null ? null : Math.round(input.durationMinutes * 60),
  });
}

function errorText(e: "missing" | "end_before_start" | "invalid_duration") {
  return e === "end_before_start" ? uk.session.endBeforeStart : e === "invalid_duration" ? uk.session.invalidDuration : uk.session.missing;
}

async function gameTotal(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], gameId: string) {
  const { data } = await supabase.from("game_totals").select("total_seconds").eq("game_id", gameId).maybeSingle();
  return Number(data?.total_seconds ?? 0);
}

export async function createSession(raw: SessionInput): Promise<SessionResult> {
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success) return { error: uk.session.missing };
  const r = resolve(parsed.data);
  if (!r.ok) return { error: errorText(r.error) };

  const { supabase } = await requireUser();
  // Проходження має належати власнику (RLS сховає чуже).
  const { data: pt } = await supabase.from("playthroughs").select("id,game_id").eq("id", parsed.data.playthroughId).maybeSingle();
  if (!pt) return { error: uk.session.saveFailed };

  const { error } = await supabase.from("sessions").insert({
    playthrough_id: pt.id,
    started_at: r.startedAt.toISOString(),
    ended_at: r.endedAt.toISOString(),
    comment: parsed.data.comment.trim() || null,
    client_id: parsed.data.clientId ?? null,
  });
  // 23505 + clientId: цей запис уже збережено раніше (повторна відправка з черги), це успіх.
  if (error && !(error.code === "23505" && parsed.data.clientId)) return { error: uk.session.saveFailed };

  revalidatePath("/");
  revalidatePath(`/games/${pt.game_id}`);
  const total = await gameTotal(supabase, pt.game_id);
  return { ok: true, message: `+${formatDuration(r.durationSeconds)} · ${uk.session.total} ${formatDuration(total)}` };
}

export async function updateSession(sessionId: string, raw: SessionInput): Promise<SessionResult> {
  if (!z.uuid().safeParse(sessionId).success) return { error: uk.session.saveFailed };
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success) return { error: uk.session.missing };
  const r = resolve(parsed.data);
  if (!r.ok) return { error: errorText(r.error) };

  const { supabase } = await requireUser();
  const { data: pt } = await supabase.from("playthroughs").select("id,game_id").eq("id", parsed.data.playthroughId).maybeSingle();
  if (!pt) return { error: uk.session.saveFailed };

  const { data, error } = await supabase
    .from("sessions")
    .update({
      playthrough_id: pt.id,
      started_at: r.startedAt.toISOString(),
      ended_at: r.endedAt.toISOString(),
      comment: parsed.data.comment.trim() || null,
    })
    .eq("id", sessionId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: uk.session.saveFailed };

  revalidatePath("/");
  revalidatePath(`/games/${pt.game_id}`);
  const total = await gameTotal(supabase, pt.game_id);
  return { ok: true, message: `${uk.session.updated} · ${uk.session.total} ${formatDuration(total)}` };
}

export async function deleteSession(sessionId: string): Promise<SessionResult> {
  if (!z.uuid().safeParse(sessionId).success) return { error: uk.session.saveFailed };
  const { supabase } = await requireUser();
  const { data: row } = await supabase.from("sessions").select("playthrough_id, playthroughs(game_id)").eq("id", sessionId).maybeSingle();
  const { error } = await supabase.from("sessions").delete().eq("id", sessionId);
  if (error) return { error: uk.session.saveFailed };
  revalidatePath("/");
  const gameId = (row as { playthroughs?: { game_id?: string } | null } | null)?.playthroughs?.game_id;
  if (gameId) revalidatePath(`/games/${gameId}`);
  return { ok: true, message: uk.session.deleted };
}
