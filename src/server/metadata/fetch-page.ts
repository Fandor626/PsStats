import "server-only";
import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { isPrivateAddress, parsePublicUrl } from "./net";

const MAX_BYTES = 1_500_000;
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

function once(url: URL): Promise<{ status: number; location?: string; body: string }> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        timeout: 8000,
        headers: { "user-agent": "PsStatsBot/1.0 (personal use)", accept: "text/html", "accept-encoding": "identity" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location: res.headers.location, body: "" });
        }
        const type = String(res.headers["content-type"] ?? "");
        if (status !== 200 || !/text\/html|application\/xhtml/i.test(type)) {
          res.resume();
          return reject(new PageFetchError("Сторінка недоступна або не HTML"));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) {
            req.destroy(new PageFetchError("Сторінка завелика"));
            return;
          }
          chunks.push(c);
        });
        res.on("end", () => resolve({ status, body: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new PageFetchError("Час очікування вичерпано")));
    req.on("error", (e) => reject(e instanceof PageFetchError ? e : new PageFetchError("Не вдалося завантажити")));
    req.end();
  });
}

export async function fetchPublicPage(raw: string): Promise<{ html: string; finalUrl: string }> {
  let url = parsePublicUrl(raw);
  if (!url) throw new PageFetchError("Недозволене посилання");
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await once(url);
    if (res.status >= 300 && res.status < 400) {
      if (!res.location) throw new PageFetchError("Некоректне перенаправлення");
      const next = parsePublicUrl(new URL(res.location, url).toString());
      if (!next) throw new PageFetchError("Недозволене перенаправлення");
      url = next;
      continue;
    }
    return { html: res.body, finalUrl: url.toString() };
  }
  throw new PageFetchError("Забагато перенаправлень");
}
