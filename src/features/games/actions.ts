"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { uk } from "@/i18n/uk";
import { createClient, requireUser } from "@/server/supabase";
import { COVER_MAX_BYTES, COVER_TYPES } from "./types";

export type FormState = { error?: string } | undefined;

// ---------- вхід / вихід ----------

const loginSchema = z.object({ email: z.email(), password: z.string().min(1) });

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: uk.login.invalid };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: uk.login.wrong };
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ---------- обкладинка ----------

function validCover(value: FormDataEntryValue | null): File | null | "invalid" {
  if (!value || typeof value === "string" || value.size === 0) return null;
  if (!COVER_TYPES.includes(value.type) || value.size > COVER_MAX_BYTES) return "invalid";
  return value;
}

async function uploadCover(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  userId: string,
  gameId: string,
  file: File,
) {
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  // Унікальне імʼя, щоб оновлене фото не віддавалося зі старого кешу.
  const path = `${userId}/${gameId}-${randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("covers")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) return null;
  return path;
}

// ---------- гра ----------

const gameSchema = z.object({
  title: z.string().trim().min(1).max(200),
  developer: z.string().trim().max(200).optional(),
  publisher: z.string().trim().max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  storyHours: z.number().min(0).max(999).nullable(),
});

const blank = (v: string | undefined) => (v && v.length > 0 ? v : null);

export async function createGame(_prev: FormState, fd: FormData): Promise<FormState> {
  const rawHours = String(fd.get("storyHours") ?? "").trim().replace(",", ".");
  const hours = rawHours === "" ? null : Number(rawHours);
  if (hours !== null && !Number.isFinite(hours)) return { error: uk.newGame.hoursInvalid };

  const title = String(fd.get("title") ?? "");
  if (!title.trim()) return { error: uk.newGame.titleRequired };

  const parsed = gameSchema.safeParse({
    title,
    developer: String(fd.get("developer") ?? ""),
    publisher: String(fd.get("publisher") ?? ""),
    description: String(fd.get("description") ?? ""),
    storyHours: hours,
  });
  if (!parsed.success) {
    return { error: hours !== null && (hours < 0 || hours > 999) ? uk.newGame.hoursInvalid : uk.newGame.failed };
  }

  const cover = validCover(fd.get("cover"));
  if (cover === "invalid") return { error: uk.newGame.photoInvalid };

  const { supabase, user } = await requireUser();
  const d = parsed.data;

  const { data: game, error } = await supabase
    .from("games")
    .insert({
      title: d.title,
      developer: blank(d.developer),
      publisher: blank(d.publisher),
      description: blank(d.description),
      story_hours: d.storyHours,
      metadata_source: "manual",
    })
    .select("id")
    .single();
  if (error || !game) return { error: uk.newGame.failed };

  // Нова гра створюється з одним порожнім проходженням «У процесі» (межі історії 1.1).
  const { error: ptError } = await supabase
    .from("playthroughs")
    .insert({ game_id: game.id, status: "in_progress" });
  if (ptError) {
    await supabase.from("games").delete().eq("id", game.id);
    return { error: uk.newGame.failed };
  }

  if (cover) {
    const path = await uploadCover(supabase, user.id, game.id, cover);
    if (path) await supabase.from("games").update({ cover_path: path }).eq("id", game.id);
  }

  revalidatePath("/");
  redirect(`/games/${game.id}`);
}

const idSchema = z.uuid();

export async function setRating(gameId: string, rating: number | null): Promise<FormState> {
  if (!idSchema.safeParse(gameId).success) return { error: uk.game.saveFailed };
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 6)) {
    return { error: uk.game.saveFailed };
  }
  const { supabase } = await requireUser();
  const { error } = await supabase.from("games").update({ rating }).eq("id", gameId);
  if (error) return { error: uk.game.saveFailed };
  revalidatePath("/");
  revalidatePath(`/games/${gameId}`);
}

export async function saveReview(gameId: string, review: string): Promise<FormState> {
  if (!idSchema.safeParse(gameId).success || review.length > 10000) {
    return { error: uk.game.saveFailed };
  }
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("games")
    .update({ review: review.trim() === "" ? null : review })
    .eq("id", gameId);
  if (error) return { error: uk.game.saveFailed };
  revalidatePath(`/games/${gameId}`);
}

export async function updateCover(gameId: string, fd: FormData): Promise<FormState> {
  if (!idSchema.safeParse(gameId).success) return { error: uk.game.saveFailed };
  const cover = validCover(fd.get("cover"));
  if (!cover) return { error: uk.newGame.photoInvalid };
  if (cover === "invalid") return { error: uk.newGame.photoInvalid };

  const { supabase, user } = await requireUser();
  const { data: game } = await supabase
    .from("games")
    .select("id,cover_path")
    .eq("id", gameId)
    .maybeSingle();
  if (!game) return { error: uk.game.saveFailed };

  const path = await uploadCover(supabase, user.id, gameId, cover);
  if (!path) return { error: uk.game.saveFailed };
  const { error } = await supabase.from("games").update({ cover_path: path }).eq("id", gameId);
  if (error) return { error: uk.game.saveFailed };
  if (game.cover_path) await supabase.storage.from("covers").remove([game.cover_path]);

  revalidatePath("/");
  revalidatePath(`/games/${gameId}`);
}
