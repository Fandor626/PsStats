"use server";

import { z } from "zod";
import { uk } from "@/i18n/uk";
import { estimateStoryHours } from "@/server/metadata/estimate";
import { fetchPublicPage } from "@/server/metadata/fetch-page";
import { parseGamePage } from "@/server/metadata/parse";
import { getRawgGame, searchRawg, type RawgHit } from "@/server/metadata/rawg";
import { requireUser } from "@/server/supabase";
import { emptyPrefill, type Prefill } from "./types";

// Ключі RAWG і Gemini читаються лише тут і в src/server (INV-3); клієнт бачить тільки результат.

export type SearchResult = { hits: RawgHit[] } | { error: string };
export type PrefillResult = { prefill: Prefill } | { error: string };

export async function searchGames(query: string): Promise<SearchResult> {
  await requireUser();
  const q = query.trim().slice(0, 100);
  if (!q) return { error: uk.newGame.titleRequired };
  try {
    return { hits: await searchRawg(q) };
  } catch {
    return { error: uk.newGame.notFound };
  }
}

export async function loadRawgGame(id: number): Promise<PrefillResult> {
  const { supabase } = await requireUser();
  if (!Number.isInteger(id) || id <= 0) return { error: uk.newGame.notFound };
  try {
    const g = await getRawgGame(id);
    const est = await estimateStoryHours(supabase, { title: g.name, developer: g.developer, year: g.year });
    return {
      prefill: {
        ...emptyPrefill,
        source: "rawg",
        sourceUrl: `https://rawg.io/games/${g.slug}`,
        title: g.name,
        developer: g.developer,
        publisher: g.publisher,
        description: g.description,
        coverUrl: g.cover,
        storyHours: est.hours != null ? String(est.hours) : "",
        storyHoursSource: est.hours != null ? "ai_estimate" : null,
        rawgPlaytime: g.playtime,
        rawgId: g.id,
        releasedYear: g.year ? Number(g.year) : null,
        genres: g.genres,
        platforms: g.platforms,
        aiStatus: est.status,
      },
    };
  } catch {
    return { error: uk.newGame.notFound };
  }
}

export async function importFromUrl(rawUrl: string): Promise<PrefillResult> {
  await requireUser();
  const url = z.string().max(2000).safeParse(rawUrl);
  if (!url.success || !/^https?:\/\//i.test(url.data.trim())) return { error: uk.newGame.urlInvalid };
  try {
    const { html, finalUrl } = await fetchPublicPage(url.data);
    const m = parseGamePage(html, finalUrl);
    if (!m.title) return { error: uk.newGame.urlNothing };
    return {
      prefill: {
        ...emptyPrefill,
        source: "url",
        sourceUrl: finalUrl,
        title: m.title,
        developer: m.developer ?? "",
        publisher: m.publisher ?? "",
        description: m.description ?? "",
        coverUrl: m.coverUrl,
      },
    };
  } catch {
    return { error: uk.newGame.urlFailed };
  }
}
