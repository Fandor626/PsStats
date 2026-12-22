"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formatDuration } from "@/domain/time";
import { uk } from "@/i18n/uk";
import { requireUser } from "@/server/supabase";

export type TimerResult = { error: string } | { ok: true; message: string };
const id = z.uuid();
const MIN_SECONDS = 60;

function refreshAll() {
  revalidatePath("/", "layout");
}

export async function startTimer(playthroughId: string): Promise<TimerResult> {
  if (!id.safeParse(playthroughId).success) return { error: uk.timer.failed };
  const { supabase } = await requireUser();
  const { data: pt } = await supabase.from("playthroughs").select("id").eq("id", playthroughId).maybeSingle();
  if (!pt) return { error: uk.timer.failed };
  const { data: existing } = await supabase.from("active_timers").select("playthrough_id").maybeSingle();
  if (existing) return { error: uk.timer.alreadyRunning };
  const { error } = await supabase.from("active_timers").insert({ playthrough_id: playthroughId });
  if (error) return { error: uk.timer.failed };
  refreshAll();
  return { ok: true, message: uk.timer.started };
}

/** Зупиняє таймер і записує сесію від моменту старту до «зараз». Коротше хвилини не записується. */
export async function stopTimer(comment = ""): Promise<TimerResult> {
  if (comment.length > 2000) return { error: uk.timer.failed };
  const { supabase } = await requireUser();
  const { data: timer } = await supabase.from("active_timers").select("playthrough_id,started_at").maybeSingle();
  if (!timer) return { error: uk.timer.none };

  const started = new Date(timer.started_at as string);
  const ended = new Date();
  const seconds = Math.round((ended.getTime() - started.getTime()) / 1000);

  let message: string = uk.timer.tooShort;
  if (seconds >= MIN_SECONDS) {
    const { error } = await supabase.from("sessions").insert({
      playthrough_id: timer.playthrough_id,
      started_at: started.toISOString(),
      ended_at: ended.toISOString(),
      comment: comment.trim() || null,
    });
    if (error) return { error: uk.timer.failed }; // таймер лишається, дані не губляться
    const { data: pt } = await supabase.from("playthroughs").select("game_id").eq("id", timer.playthrough_id).maybeSingle();
    const { data: total } = pt
      ? await supabase.from("game_totals").select("total_seconds").eq("game_id", pt.game_id).maybeSingle()
      : { data: null };
    message = `+${formatDuration(seconds)} · ${uk.session.total} ${formatDuration(Number(total?.total_seconds ?? seconds))}`;
  }
  await supabase.from("active_timers").delete().eq("playthrough_id", timer.playthrough_id);
  refreshAll();
  return { ok: true, message };
}

export async function cancelTimer(): Promise<TimerResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("active_timers").delete().not("playthrough_id", "is", null);
  if (error) return { error: uk.timer.failed };
  refreshAll();
  return { ok: true, message: uk.timer.cancelled };
}
