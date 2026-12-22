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

/** Пауза / відновлення: поточний відрізок додається до accumulated_seconds. */
export async function pauseTimer(): Promise<TimerResult> {
  const { supabase } = await requireUser();
  const { data: t } = await supabase.from("active_timers").select("started_at,paused_at,accumulated_seconds,playthrough_id").maybeSingle();
  if (!t) return { error: uk.timer.none };
  if (t.paused_at) return { ok: true, message: uk.timer.paused };
  const seg = Math.max(0, Math.round((Date.now() - Date.parse(t.started_at as string)) / 1000));
  const { error } = await supabase
    .from("active_timers")
    .update({ paused_at: new Date().toISOString(), accumulated_seconds: Number(t.accumulated_seconds) + seg })
    .eq("playthrough_id", t.playthrough_id);
  if (error) return { error: uk.timer.failed };
  refreshAll();
  return { ok: true, message: uk.timer.paused };
}

export async function resumeTimer(): Promise<TimerResult> {
  const { supabase } = await requireUser();
  const { data: t } = await supabase.from("active_timers").select("paused_at,playthrough_id").maybeSingle();
  if (!t) return { error: uk.timer.none };
  if (!t.paused_at) return { ok: true, message: uk.timer.resumed };
  const { error } = await supabase
    .from("active_timers")
    .update({ paused_at: null, started_at: new Date().toISOString() })
    .eq("playthrough_id", t.playthrough_id);
  if (error) return { error: uk.timer.failed };
  refreshAll();
  return { ok: true, message: uk.timer.resumed };
}

/**
 * Зупиняє таймер і записує сесію тривалістю «активний час» (без пауз), що закінчується «зараз».
 * Якщо вказано overrideMinutes (захист від забутого таймера), береться воно. Коротше хвилини не записується.
 */
export async function stopTimer(comment = "", overrideMinutes?: number): Promise<TimerResult> {
  if (comment.length > 2000) return { error: uk.timer.failed };
  if (overrideMinutes !== undefined && !(Number.isFinite(overrideMinutes) && overrideMinutes >= 0 && overrideMinutes <= 24 * 60)) {
    return { error: uk.timer.failed };
  }
  const { supabase } = await requireUser();
  const { data: timer } = await supabase
    .from("active_timers")
    .select("playthrough_id,started_at,paused_at,accumulated_seconds")
    .maybeSingle();
  if (!timer) return { error: uk.timer.none };

  const ended = new Date();
  const segment = timer.paused_at ? 0 : Math.max(0, Math.round((ended.getTime() - Date.parse(timer.started_at as string)) / 1000));
  const active = Number(timer.accumulated_seconds ?? 0) + segment;
  const seconds = overrideMinutes !== undefined ? Math.round(overrideMinutes * 60) : active;
  const started = new Date(ended.getTime() - seconds * 1000);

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
