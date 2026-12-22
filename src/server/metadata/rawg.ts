import "server-only";
import { z } from "zod";

const BASE = "https://api.rawg.io/api";

export type RawgHit = { id: number; name: string; year: string | null; platforms: string[]; cover: string | null };
export type RawgGame = {
  id: number;
  slug: string;
  name: string;
  developer: string;
  publisher: string;
  description: string;
  cover: string | null;
  year: string | null;
  playtime: number | null;
  genres: string[];
  platforms: string[];
};

export class RawgUnavailable extends Error {}

function key() {
  const k = process.env.RAWG_API_KEY;
  if (!k) throw new RawgUnavailable("RAWG_API_KEY не задано");
  return k;
}

async function get(path: string, params: Record<string, string>) {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("key", key());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  } catch {
    throw new RawgUnavailable("RAWG недоступний");
  }
  if (!res.ok) throw new RawgUnavailable(`RAWG ${res.status}`);
  return res.json();
}

const names = z.array(z.object({ name: z.string() })).nullish();
const searchSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      released: z.string().nullish(),
      background_image: z.string().nullish(),
      platforms: z.array(z.object({ platform: z.object({ name: z.string() }) })).nullish(),
    }),
  ),
});
const detailSchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  released: z.string().nullish(),
  background_image: z.string().nullish(),
  description_raw: z.string().nullish(),
  playtime: z.number().nullish(),
  developers: names,
  publishers: names,
  genres: names,
  platforms: z.array(z.object({ platform: z.object({ name: z.string() }) })).nullish(),
});

const year = (d?: string | null) => (d && /^\d{4}/.test(d) ? d.slice(0, 4) : null);
const https = (u?: string | null) => (u && u.startsWith("https://") ? u : null);

export async function searchRawg(query: string): Promise<RawgHit[]> {
  const data = searchSchema.parse(await get("/games", { search: query, search_precise: "true", page_size: "8" }));
  return data.results.map((r) => ({
    id: r.id,
    name: r.name,
    year: year(r.released),
    platforms: (r.platforms ?? []).map((p) => p.platform.name).slice(0, 4),
    cover: https(r.background_image),
  }));
}

export async function getRawgGame(id: number): Promise<RawgGame> {
  const d = detailSchema.parse(await get(`/games/${id}`, {}));
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    developer: (d.developers ?? []).map((x) => x.name).join(", "),
    publisher: (d.publishers ?? []).map((x) => x.name).join(", "),
    description: (d.description_raw ?? "").slice(0, 5000),
    cover: https(d.background_image),
    year: year(d.released),
    playtime: d.playtime && d.playtime > 0 ? d.playtime : null,
    genres: (d.genres ?? []).map((x) => x.name).slice(0, 10),
    platforms: (d.platforms ?? []).map((p) => p.platform.name).slice(0, 12),
  };
}
