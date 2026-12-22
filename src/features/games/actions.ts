"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { uk } from "@/i18n/uk";
import { fetchPublicImage } from "@/server/metadata/fetch-page";
import { createClient, requireUser } from "@/server/supabase";
import { COVER_MAX_BYTES, COVER_TYPES, isPlatform, type FieldSource, type Prefill, type Shelf } from "./types";

export type FormState = { error?: string; ok?: boolean } | undefined;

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

const shelfOf = (v: FormDataEntryValue | null): Shelf => (v === "backlog" || v === "wishlist" ? v : "library");

/** Ціна в гривнях: порожньо → null; некоректне → "invalid". */
function parsePrice(raw: FormDataEntryValue | null): number | null | "invalid" {
  const t = String(raw ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n <= 99999 ? Math.round(n * 100) / 100 : "invalid";
}

const blank = (v: string | undefined) => (v && v.length > 0 ? v : null);

const prefillSchema = z.object({
  source: z.enum(["rawg", "url", "manual"]),
  sourceUrl: z.url().max(2000).nullable(),
  title: z.string().max(200),
  developer: z.string().max(200),
  publisher: z.string().max(200),
  description: z.string().max(5000),
  coverUrl: z.url().max(2000).nullable(),
  storyHours: z.string().max(10),
  storyHoursSource: z.enum(["ai_estimate"]).nullable(),
  rawgPlaytime: z.number().nullable(),
  rawgId: z.number().int().positive().nullable(),
  releasedYear: z.number().int().min(1950).max(2100).nullable(),
  genres: z.array(z.string().max(60)).max(20),
  platforms: z.array(z.string().max(60)).max(20),
  aiStatus: z.enum(["ok", "cached", "unavailable", "limit", "disabled"]).nullable(),
});

function readPrefill(raw: FormDataEntryValue | null): Prefill | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    const parsed = prefillSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const p = parsed.data;
    // Посилання на джерело лише https; обкладинка теж.
    if (p.coverUrl && !p.coverUrl.startsWith("https://")) p.coverUrl = null;
    if (p.sourceUrl && !/^https?:\/\//.test(p.sourceUrl)) p.sourceUrl = null;
    return p;
  } catch {
    return null;
  }
}

/** Джерело кожного поля й кількість ручних правок щодо предзаповнення (AD-6). */
function attribute(
  prefill: Prefill | null,
  values: { title: string; developer: string; publisher: string; description: string; storyHours: string },
  coverUploaded: boolean,
) {
  const sources: Record<string, FieldSource> = {};
  let edits = 0;
  const base: FieldSource = prefill?.source ?? "manual";

  const mark = (field: keyof typeof values, original: string, key: string, originalSource: FieldSource) => {
    const now = values[field];
    if (!now) {
      if (prefill && original) edits++; // власник стер значення з джерела
      return;
    }
    if (prefill && original && now === original) {
      sources[key] = originalSource;
    } else {
      sources[key] = "manual";
      if (prefill && original) edits++;
    }
  };

  mark("title", prefill?.title ?? "", "title", base);
  mark("developer", prefill?.developer ?? "", "developer", base);
  mark("publisher", prefill?.publisher ?? "", "publisher", base);
  mark("description", prefill?.description ?? "", "description", base);
  mark("storyHours", prefill?.storyHours ?? "", "story_hours", prefill?.storyHoursSource ?? base);

  if (coverUploaded) {
    sources.cover = "manual";
    if (prefill?.coverUrl) edits++;
  } else if (prefill?.coverUrl) {
    sources.cover = base;
  }
  return { sources, edits };
}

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
  const price = parsePrice(fd.get("price"));
  if (price === "invalid") return { error: uk.price.invalid };

  const { supabase, user } = await requireUser();
  const d = parsed.data;
  const prefill = readPrefill(fd.get("prefill"));
  const { sources, edits } = attribute(
    prefill,
    {
      title: d.title,
      developer: d.developer ?? "",
      publisher: d.publisher ?? "",
      description: d.description ?? "",
      storyHours: d.storyHours === null ? "" : String(d.storyHours),
    },
    !!cover,
  );

  const { data: game, error } = await supabase
    .from("games")
    .insert({
      title: d.title,
      developer: blank(d.developer),
      publisher: blank(d.publisher),
      description: blank(d.description),
      story_hours: d.storyHours,
      cover_url: prefill?.coverUrl ?? null,
      source_url: prefill?.sourceUrl ?? null,
      rawg_id: prefill?.rawgId ?? null,
      released_year: prefill?.releasedYear ?? null,
      genres: prefill?.genres ?? [],
      platforms: prefill?.platforms ?? [],
      shelf: shelfOf(fd.get("shelf")),
      price_uah: price,
      metadata_source: prefill?.source ?? "manual",
      field_sources: sources,
      manual_edit_count: edits,
    })
    .select("id")
    .single();
  if (error || !game) return { error: uk.newGame.failed };

  // Нова гра створюється з одним порожнім проходженням «У процесі» (межі історії 1.1).
  const { error: ptError } = await supabase
    .from("playthroughs")
    .insert({ game_id: game.id, status: "in_progress", platform: isPlatform(fd.get("platform")) ? fd.get("platform") : "ps4" });
  if (ptError) {
    await supabase.from("games").delete().eq("id", game.id);
    return { error: uk.newGame.failed };
  }

  if (cover) {
    const path = await uploadCover(supabase, user.id, game.id, cover);
    if (path) await supabase.from("games").update({ cover_path: path }).eq("id", game.id);
  } else if (prefill?.coverUrl) {
    // Копіюємо обкладинку з RAWG/сторінки до власного сховища, щоб посилання не «протухло».
    // Збій не критичний: лишається cover_url.
    try {
      const img = await fetchPublicImage(prefill.coverUrl);
      const file = new File([new Uint8Array(img.bytes)], "cover", { type: img.type });
      const path = await uploadCover(supabase, user.id, game.id, file);
      if (path) await supabase.from("games").update({ cover_path: path }).eq("id", game.id);
    } catch {
      /* залишаємо посилання */
    }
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

// ---------- редагування й видалення гри ----------

const FIELD_MAP = [
  ["title", "title"],
  ["developer", "developer"],
  ["publisher", "publisher"],
  ["description", "description"],
  ["story_hours", "storyHours"],
] as const;

export async function updateGame(gameId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  if (!idSchema.safeParse(gameId).success) return { error: uk.game.saveFailed };

  const rawHours = String(fd.get("storyHours") ?? "").trim().replace(",", ".");
  const hours = rawHours === "" ? null : Number(rawHours);
  if (hours !== null && !Number.isFinite(hours)) return { error: uk.newGame.hoursInvalid };
  if (!String(fd.get("title") ?? "").trim()) return { error: uk.newGame.titleRequired };

  const parsed = gameSchema.safeParse({
    title: String(fd.get("title") ?? ""),
    developer: String(fd.get("developer") ?? ""),
    publisher: String(fd.get("publisher") ?? ""),
    description: String(fd.get("description") ?? ""),
    storyHours: hours,
  });
  if (!parsed.success) {
    return { error: hours !== null && (hours < 0 || hours > 999) ? uk.newGame.hoursInvalid : uk.newGame.failed };
  }
  const d = parsed.data;

  const price = parsePrice(fd.get("price"));
  if (price === "invalid") return { error: uk.price.invalid };

  const { supabase } = await requireUser();
  const { data: old } = await supabase.from("games").select("*").eq("id", gameId).maybeSingle();
  if (!old) return { error: uk.game.saveFailed };

  const next: Record<string, string | number | null> = {
    title: d.title,
    developer: blank(d.developer),
    publisher: blank(d.publisher),
    description: blank(d.description),
    story_hours: d.storyHours,
  };
  const sources: Record<string, FieldSource> = { ...(old.field_sources ?? {}) };
  let changed = 0;
  for (const [column, key] of FIELD_MAP) {
    const before = old[column] === null || old[column] === undefined ? null : String(old[column]);
    const after = next[column] === null ? null : String(next[column]);
    if (before !== after) {
      changed++;
      if (after === null) delete sources[key === "storyHours" ? "story_hours" : key];
      else sources[key === "storyHours" ? "story_hours" : key] = "manual";
    }
  }

  const { error } = await supabase
    .from("games")
    .update({ ...next, price_uah: price, field_sources: sources, manual_edit_count: (old.manual_edit_count ?? 0) + changed })
    .eq("id", gameId);
  if (error) return { error: uk.game.saveFailed };

  revalidatePath("/");
  revalidatePath(`/games/${gameId}`);
  return { ok: true };
}

export async function deleteGame(gameId: string): Promise<FormState> {
  if (!idSchema.safeParse(gameId).success) return { error: uk.game.saveFailed };
  const { supabase } = await requireUser();
  const { data: game } = await supabase.from("games").select("id,cover_path").eq("id", gameId).maybeSingle();
  if (!game) return { error: uk.game.saveFailed };
  // Проходження й сесії видаляються каскадом у базі.
  const { error } = await supabase.from("games").delete().eq("id", gameId);
  if (error) return { error: uk.game.saveFailed };
  if (game.cover_path) await supabase.storage.from("covers").remove([game.cover_path]);
  revalidatePath("/");
  revalidatePath("/stats");
  redirect("/");
}

export async function setShelf(gameId: string, shelf: string): Promise<FormState> {
  if (!idSchema.safeParse(gameId).success || !["library", "backlog", "wishlist"].includes(shelf)) return { error: uk.game.saveFailed };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("games").update({ shelf }).eq("id", gameId);
  if (error) return { error: uk.game.saveFailed };
  revalidatePath("/");
  revalidatePath(`/games/${gameId}`);
}
