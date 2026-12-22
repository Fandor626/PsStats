"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { uk } from "@/i18n/uk";
import { estimateStoryHours } from "@/server/metadata/estimate";
import { getRawgGame, searchRawg } from "@/server/metadata/rawg";
import { requireUser } from "@/server/supabase";
import type { FieldSource } from "./types";

export type RefreshResult = { error: string } | { ok: true; message: string };

/**
 * Оновлює метадані з RAWG. Ручні правки власника ніколи не перезаписуються (AD-6):
 * змінюються лише поля, чиє джерело не «вручну». Жанри, платформи й рік додаються завжди.
 */
export async function refreshMetadata(gameId: string): Promise<RefreshResult> {
  if (!z.uuid().safeParse(gameId).success) return { error: uk.refresh.failed };
  const { supabase } = await requireUser();
  const { data: game } = await supabase.from("games").select("*").eq("id", gameId).maybeSingle();
  if (!game) return { error: uk.refresh.failed };

  let rawgId: number | null = game.rawg_id ?? null;
  try {
    if (!rawgId) {
      // Старі гри без rawg_id: беремо лише точний збіг назви, щоб не підмінити іншу гру.
      const hits = await searchRawg(game.title);
      const exact = hits.find((h) => h.name.trim().toLowerCase() === String(game.title).trim().toLowerCase());
      if (!exact) return { error: uk.refresh.noExact };
      rawgId = exact.id;
    }
    const g = await getRawgGame(rawgId);

    const sources: Record<string, FieldSource> = { ...(game.field_sources ?? {}) };
    const patch: Record<string, unknown> = {
      rawg_id: g.id,
      released_year: g.year ? Number(g.year) : null,
      genres: g.genres,
      platforms: g.platforms,
      source_url: game.source_url ?? `https://rawg.io/games/${g.slug}`,
    };
    const fill = (column: string, key: string, value: string | null) => {
      if (sources[key] === "manual" || !value) return;
      patch[column] = value;
      sources[key] = "rawg";
    };
    fill("developer", "developer", g.developer || null);
    fill("publisher", "publisher", g.publisher || null);
    fill("description", "description", g.description || null);
    if (!game.cover_path && !game.cover_url && g.cover) {
      patch.cover_url = g.cover;
      sources.cover = "rawg";
    }

    if ((game.story_hours === null || sources.story_hours === "ai_estimate") && sources.story_hours !== "manual") {
      const est = await estimateStoryHours(supabase, { title: g.name, developer: g.developer, year: g.year });
      if (est.hours !== null) {
        patch.story_hours = est.hours;
        sources.story_hours = "ai_estimate";
      }
    }

    patch.field_sources = sources;
    if (!game.metadata_source || game.metadata_source === "manual") patch.metadata_source = "rawg";
    const { error } = await supabase.from("games").update(patch).eq("id", gameId);
    if (error) return { error: uk.refresh.failed };
    revalidatePath(`/games/${gameId}`);
    revalidatePath("/");
    return { ok: true, message: uk.refresh.done };
  } catch {
    return { error: uk.refresh.failed };
  }
}
