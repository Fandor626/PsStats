"use server";

import { z } from "zod";
import { uk } from "@/i18n/uk";
import { estimateStoryHours } from "@/server/metadata/estimate";
import { fetchPublicPage } from "@/server/metadata/fetch-page";
import { parseGamePage } from "@/server/metadata/parse";
import { getRawgGame, searchRawg } from "@/server/metadata/rawg";
import { getSteamGame, searchSteam, steamAppId } from "@/server/metadata/steam";
import { requireUser } from "@/server/supabase";
import { emptyPrefill, type Prefill } from "./types";

// Ключі RAWG і Gemini читаються лише тут і в src/server (INV-3); клієнт бачить тільки результат.

/** ref: "rawg:123" або "steam:456"; клієнт не знає про постачальника. */
export type GameHit = { ref: string; name: string; year: string | null; platforms: string[]; cover: string | null; source: "rawg" | "steam" };
export type SearchResult = { hits: GameHit[] } | { error: string };
export type PrefillResult = { prefill: Prefill } | { error: string };

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Пошук одразу у RAWG (якщо є ключ) і Steam (без ключа); збої одного не ламають інший. */
export async function searchGames(query: string): Promise<SearchResult> {
  await requireUser();
  const q = query.trim().slice(0, 100);
  if (!q) return { error: uk.newGame.titleRequired };
  const [rawg, steam] = await Promise.allSettled([searchRawg(q), searchSteam(q)]);
  const hits: GameHit[] = [];
  if (rawg.status === "fulfilled") {
    hits.push(...rawg.value.map((h) => ({ ...h, ref: `rawg:${h.id}`, source: "rawg" as const })));
  }
  if (steam.status === "fulfilled") {
    const seen = new Set(hits.map((h) => norm(h.name)));
    hits.push(
      ...steam.value
        .filter((h) => !seen.has(norm(h.name)))
        .map((h) => ({ ...h, ref: `steam:${h.id}`, source: "steam" as const })),
    );
  }
  if (hits.length === 0 && rawg.status === "rejected" && steam.status === "rejected") return { error: uk.newGame.searchFailed };
  return { hits };
}

export async function loadGame(ref: string): Promise<PrefillResult> {
  const m = /^(rawg|steam):(\d+)$/.exec(ref);
  if (!m) return { error: uk.newGame.notFound };
  return m[1] === "rawg" ? loadRawgGame(Number(m[2])) : loadSteamGame(Number(m[2]));
}

async function loadSteamGame(id: number): Promise<PrefillResult> {
  const { supabase } = await requireUser();
  if (!Number.isInteger(id) || id <= 0) return { error: uk.newGame.notFound };
  try {
    const g = await getSteamGame(id);
    const est = await estimateStoryHours(supabase, { title: g.name, developer: g.developer, year: g.year });
    return {
      prefill: {
        ...emptyPrefill,
        source: "url",
        sourceUrl: `https://store.steampowered.com/app/${id}`,
        title: g.name,
        developer: g.developer,
        publisher: g.publisher,
        description: g.description,
        coverUrl: g.cover,
        storyHours: est.hours != null ? String(est.hours) : "",
        storyHoursSource: est.hours != null ? "ai_estimate" : null,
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

async function loadRawgGame(id: number): Promise<PrefillResult> {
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
  const steamId = steamAppId(url.data);
  if (steamId) {
    const r = await loadSteamGame(steamId);
    if ("prefill" in r) return r;
  }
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
