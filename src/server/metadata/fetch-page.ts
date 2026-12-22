import "server-only";
import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { isPrivateAddress, parsePublicUrl } from "./net";

const MAX_BYTES = 1_500_000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_REDIRECTS = 3;

export class PageFetchError extends Error {}

/** DNS-перевірка прямо під час з'єднання: захищає й від підміни адреси між перевіркою та запитом. */
const safeLookup = ((host: string, options: unknown, cb: unknown) => {
  const callback = (typeof options === "function" ? options : cb) as (...a: unknown[]) => void;
  dnsLookup(host, { all: true }, (err, addresses) => {
    if (err) return callback(err);
    const list = addresses as { address: string; family: number }[];
    if (list.length === 0 || list.some((a) => isPrivateAddress(a.address))) {
      return callback(new PageFetchError("Адреса недозволена"));
    }
    const wantsAll = typeof options === "object" && options !== null && (options as { all?: boolean }).all;
    if (wantsAll) return callback(null, list);
    return callback(null, list[0].address, list[0].family);
  });
}) as unknown as NonNullable<http.RequestOptions["lookup"]>;

type Kind = "html" | "image";

function once(url: URL, kind: Kind): Promise<{ status: number; location?: string; body: Buffer; type: string }> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        timeout: 8000,
        headers: { "user-agent": "PsStatsBot/1.0 (personal use)", accept: kind === "html" ? "text/html" : "image/jpeg,image/png,image/webp", "accept-encoding": "identity" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location: res.headers.location, body: Buffer.alloc(0), type: "" });
        }
        const type = String(res.headers["content-type"] ?? "");
        const okType = kind === "html" ? /text\/html|application\/xhtml/i.test(type) : /^image\/(jpeg|png|webp)/i.test(type);
        if (status !== 200 || !okType) {
          res.resume();
          return reject(new PageFetchError("Ресурс недоступний або має невірний тип"));
        }
        const limit = kind === "html" ? MAX_BYTES : MAX_IMAGE_BYTES;
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > limit) {
            req.destroy(new PageFetchError("Сторінка завелика"));
            return;
          }
          chunks.push(c);
        });
        res.on("end", () => resolve({ status, body: Buffer.concat(chunks), type: type.split(";")[0].trim().toLowerCase() }));
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new PageFetchError("Час очікування вичерпано")));
    req.on("error", (e) => reject(e instanceof PageFetchError ? e : new PageFetchError("Не вдалося завантажити")));
    req.end();
  });
}

async function fetchFollowing(raw: string, kind: Kind) {
  let url = parsePublicUrl(raw);
  if (!url) throw new PageFetchError("Недозволене посилання");
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await once(url, kind);
    if (res.status >= 300 && res.status < 400) {
      if (!res.location) throw new PageFetchError("Некоректне перенаправлення");
      const next = parsePublicUrl(new URL(res.location, url).toString());
      if (!next) throw new PageFetchError("Недозволене перенаправлення");
      url = next;
      continue;
    }
    return { res, finalUrl: url.toString() };
  }
  throw new PageFetchError("Забагато перенаправлень");
}

export async function fetchPublicPage(raw: string): Promise<{ html: string; finalUrl: string }> {
  const { res, finalUrl } = await fetchFollowing(raw, "html");
  return { html: res.body.toString("utf8"), finalUrl };
}

/** Завантажує зображення (jpeg/png/webp ≤ 4 МБ) із тими самими захистами від SSRF. */
export async function fetchPublicImage(raw: string): Promise<{ bytes: Buffer; type: string }> {
  const { res } = await fetchFollowing(raw, "image");
  return { bytes: res.body, type: res.type };
}
