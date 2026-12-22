import "server-only";
import { z } from "zod";

// Steam Store: публічне API без ключа. Дає пошук за назвою та повні дані гри
// (розробник, видавець, опис, жанри, рік), чого немає в розмітці сторінки магазину.
const STORE = "https://store.steampowered.com";

export type SteamHit = { id: number; name: string; year: string | null; platforms: string[]; cover: string | null };
export type SteamGame = {
  id: number;
  name: string;
  developer: string;
  publisher: string;
  description: string;
  cover: string | null;
  year: string | null;
  genres: string[];
  platforms: string[];
};

async function getJson(url: URL): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store", headers: { "accept-language": "uk" } });
  if (!res.ok) throw new Error(`Steam ${res.status}`);
  return res.json();
}

const searchSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        tiny_image: z.string().nullish(),
        platforms: z.object({ windows: z.boolean().nullish(), mac: z.boolean().nullish(), linux: z.boolean().nullish() }).nullish(),
      }),
    )
    .default([]),
});

export async function searchSteam(query: string): Promise<SteamHit[]> {
  const url = new URL(`${STORE}/api/storesearch/`);
  url.searchParams.set("term", query);
  url.searchParams.set("l", "ukrainian");
  url.searchParams.set("cc", "ua");
  const data = searchSchema.parse(await getJson(url));
  return data.items
    .filter((i) => !/soundtrack|artbook|art book|\bdlc\b|demo$/i.test(i.name))
    .slice(0, 8)
    .map((i) => ({
    id: i.id,
    name: i.name,
    year: null,
    platforms: ["Steam"],
    cover: i.tiny_image?.startsWith("https://") ? i.tiny_image : null,
  }));
}

const names = z.array(z.string()).nullish();
const detailSchema = z.record(
  z.string(),
  z.object({
    success: z.boolean(),
    data: z
      .object({
        name: z.string(),
        short_description: z.string().nullish(),
        header_image: z.string().nullish(),
        developers: names,
        publishers: names,
        genres: z.array(z.object({ description: z.string() })).nullish(),
        release_date: z.object({ date: z.string().nullish() }).nullish(),
      })
      .optional(),
  }),
);

const strip = (s: string) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export async function getSteamGame(id: number): Promise<SteamGame> {
  const url = new URL(`${STORE}/api/appdetails`);
  url.searchParams.set("appids", String(id));
  url.searchParams.set("l", "ukrainian");
  url.searchParams.set("cc", "ua");
  const entry = detailSchema.parse(await getJson(url))[String(id)];
  if (!entry?.success || !entry.data) throw new Error("Steam: гру не знайдено");
  const d = entry.data;
  const year = d.release_date?.date?.match(/\b(19|20)\d{2}\b/)?.[0] ?? null;
  return {
    id,
    name: d.name,
    developer: (d.developers ?? []).join(", ").slice(0, 200),
    publisher: (d.publishers ?? []).join(", ").slice(0, 200),
    description: strip(d.short_description ?? "").slice(0, 5000),
    cover: d.header_image?.startsWith("https://") ? d.header_image : null,
    year,
    genres: (d.genres ?? []).map((g) => g.description).slice(0, 10),
    platforms: ["Steam"],
  };
}

/** id застосунку з адреси магазину: store.steampowered.com/app/1234/... */
export function steamAppId(rawUrl: string): number | null {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname !== "store.steampowered.com") return null;
    const m = u.pathname.match(/^\/app\/(\d+)/);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}
