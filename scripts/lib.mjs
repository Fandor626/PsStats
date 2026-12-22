// Спільні функції експорту й відновлення (без залежностей; Node ≥ 22).
// Ключ service-role використовується ЛИШЕ тут і в GitHub Actions (AD-4, AD-7), не в застосунку.

// Порядок важливий: батьківські таблиці раніше за дочірні.
export const TABLES = ["games", "playthroughs", "sessions", "ai_estimates", "settings"];
// Порядок сторінок для таблиць без created_at/id.
const ORDER = { ai_estimates: "created_at.asc,key.asc", settings: "user_id.asc" };
// Згенеровані колонки не можна вставляти.
export const GENERATED = { sessions: ["duration_seconds"] };
const PAGE = 1000;

export function headers(key, extra = {}) {
  return { apikey: key, authorization: `Bearer ${key}`, ...extra };
}

export async function fetchAll(baseUrl, key, table, fetchImpl = fetch) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const order = ORDER[table] ?? "created_at.asc,id.asc";
    const res = await fetchImpl(`${baseUrl}/rest/v1/${table}?select=*&order=${order}`, {
      headers: headers(key, { range: `${from}-${from + PAGE - 1}`, "range-unit": "items" }),
    });
    if (!res.ok) throw new Error(`Експорт ${table}: HTTP ${res.status}`);
    const page = await res.json();
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/** Підсумок для звірки: кількість рядків і сума секунд сесій. */
export function summarize(tables) {
  const counts = Object.fromEntries(TABLES.map((t) => [t, (tables[t] ?? []).length]));
  const sessionSeconds = (tables.sessions ?? []).reduce(
    (acc, s) => acc + Math.round((Date.parse(s.ended_at) - Date.parse(s.started_at)) / 1000),
    0,
  );
  return { counts, sessionSeconds };
}

/** Рядки для вставки: без згенерованих колонок, з новим власником; перше посилання на основне проходження обнуляється. */
export function prepareRows(table, rows, ownerId) {
  const drop = new Set(GENERATED[table] ?? []);
  return rows.map((row) => {
    const out = {};
    for (const [k, v] of Object.entries(row)) if (!drop.has(k)) out[k] = v;
    if (ownerId && "user_id" in out) out.user_id = ownerId;
    if (table === "games") out.primary_playthrough_id = null;
    return out;
  });
}

export function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}
