#!/usr/bin/env node
// Експорт усіх таблиць у JSON. Змінні: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Вивід: шлях аргументом.
import { writeFileSync } from "node:fs";
import { TABLES, fetchAll, summarize } from "./lib.mjs";

const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const out = process.argv[2] ?? `psstats-export-${new Date().toISOString().slice(0, 10)}.json`;
if (!url || !key) {
  console.error("Потрібні SUPABASE_URL і SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const tables = {};
for (const t of TABLES) tables[t] = await fetchAll(url, key, t);
const summary = summarize(tables);
writeFileSync(out, JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), summary, tables }));
// Окремий файл лише з лічильниками: його читає крок, що записує успіх у журнал після завантаження артефакту.
writeFileSync("export-summary.json", JSON.stringify(summary));
// У журнал — лише лічильники, жодних даних і ключів.
console.log("Експорт готовий:", JSON.stringify(summary));
