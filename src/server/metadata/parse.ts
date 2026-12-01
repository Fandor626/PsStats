// Детермінований розбір сторінки гри (AD-6): JSON-LD VideoGame і OpenGraph. Без LLM.
export type PageMetadata = {
  title: string | null;
  developer: string | null;
  publisher: string | null;
  description: string | null;
  coverUrl: string | null;
};

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const clean = (s: unknown, max: number): string | null => {
  if (typeof s !== "string") return null;
  const t = decodeEntities(s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
};

function names(v: unknown): string | null {
  const list = Array.isArray(v) ? v : [v];
  const out = list
    .map((x) => (typeof x === "string" ? x : x && typeof x === "object" ? (x as { name?: unknown }).name : null))
    .map((x) => clean(x, 200))
    .filter((x): x is string => !!x);
  return out.length ? out.join(", ").slice(0, 200) : null;
}

function imageUrl(v: unknown): string | null {
  const first = Array.isArray(v) ? v[0] : v;
  if (typeof first === "string") return first;
  if (first && typeof first === "object") {
    const u = (first as { url?: unknown }).url;
    return typeof u === "string" ? u : null;
  }
  return null;
}

function absoluteHttps(raw: string | null, base: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(decodeEntities(raw), base);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function flatten(node: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(node)) node.forEach((n) => flatten(n, out));
  else if (node && typeof node === "object") {
    out.push(node as Record<string, unknown>);
    const graph = (node as { "@graph"?: unknown })["@graph"];
    if (graph) flatten(graph, out);
  }
  return out;
}

function isVideoGame(o: Record<string, unknown>): boolean {
  const t = o["@type"];
  const types = Array.isArray(t) ? t : [t];
  return types.some((x) => typeof x === "string" && /^VideoGame$/i.test(x));
}

function metaContent(html: string, key: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const k = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (k !== key) continue;
    const c = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const v = c?.[1] ?? c?.[2];
    if (v) return v;
  }
  return null;
}

export function parseGamePage(html: string, pageUrl: string): PageMetadata {
  const result: PageMetadata = { title: null, developer: null, publisher: null, description: null, coverUrl: null };

  const blocks = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    let json: unknown;
    try {
      json = JSON.parse(b[1].trim());
    } catch {
      continue;
    }
    const game = flatten(json).find(isVideoGame);
    if (!game) continue;
    result.title = clean(game.name, 200);
    result.developer = names(game.author ?? game.creator ?? game.developer);
    result.publisher = names(game.publisher);
    result.description = clean(game.description, 5000);
    result.coverUrl = absoluteHttps(imageUrl(game.image), pageUrl);
    break;
  }

  result.title ??= clean(metaContent(html, "og:title"), 200);
  result.title ??= clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200);
  result.description ??= clean(metaContent(html, "og:description") ?? metaContent(html, "description"), 5000);
  result.coverUrl ??= absoluteHttps(metaContent(html, "og:image"), pageUrl);
  return result;
}
