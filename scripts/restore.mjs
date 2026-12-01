#!/usr/bin/env node
// Відновлення з JSON-експорту в ЧИСТУ базу (міграції вже виконано, власника створено).
// Використання: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/restore.mjs export.json <uuid-нового-власника>
import { readFileSync } from "node:fs";
import { TABLES, chunk, fetchAll, headers, prepareRows, summarize } from "./lib.mjs";

const [file, ownerId] = process.argv.slice(2);
const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!file || !ownerId || !url || !key) {
  console.error("Використання: node scripts/restore.mjs <export.json> <owner-uuid> (+ SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)");
  process.exit(1);
}

const dump = JSON.parse(readFileSync(file, "utf8"));

async function post(table, rows, extra = {}) {
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: headers(key, { "content-type": "application/json", prefer: "resolution=merge-duplicates,return=minimal", ...extra }),
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`Вставка ${table}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
}

for (const t of TABLES) {
  for (const part of chunk(prepareRows(t, dump.tables[t] ?? [], ownerId), 500)) await post(t, part);
  console.log(`Відновлено ${t}: ${(dump.tables[t] ?? []).length}`);
}

// Основне проходження відновлюємо окремо, коли всі проходження вже є.
for (const g of dump.tables.games ?? []) {
  if (!g.primary_playthrough_id) continue;
  const res = await fetch(`${url}/rest/v1/games?id=eq.${g.id}`, {
    method: "PATCH",
    headers: headers(key, { "content-type": "application/json", prefer: "return=minimal" }),
    body: JSON.stringify({ primary_playthrough_id: g.primary_playthrough_id }),
  });
  if (!res.ok) throw new Error(`Основне проходження ${g.id}: HTTP ${res.status}`);
}

// Звірка: кількість рядків і сума секунд сесій мають збігтися з експортом.
const restored = {};
for (const t of TABLES) restored[t] = await fetchAll(url, key, t);
const a = summarize(dump.tables);
const b = summarize(restored);
const same = JSON.stringify(a) === JSON.stringify(b);
console.log("Експорт :", JSON.stringify(a));
console.log("Відновлено:", JSON.stringify(b));
console.log(same ? "ЗБІГАЄТЬСЯ ✓" : "НЕ ЗБІГАЄТЬСЯ ✗");
process.exit(same ? 0 : 2);
