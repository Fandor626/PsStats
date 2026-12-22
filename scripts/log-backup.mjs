#!/usr/bin/env node
// Записує успішну копію в backup_log (лічильники без даних). Викликати ПІСЛЯ завантаження артефакту.
import { readFileSync } from "node:fs";
import { headers } from "./lib.mjs";

const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const file = process.argv[2] ?? "export-summary.json";
if (!url || !key) {
  console.error("Потрібні SUPABASE_URL і SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const summary = JSON.parse(readFileSync(file, "utf8"));
const res = await fetch(`${url}/rest/v1/backup_log`, {
  method: "POST",
  headers: headers(key, { "content-type": "application/json", prefer: "return=minimal" }),
  body: JSON.stringify({ counts: summary.counts, session_seconds: summary.sessionSeconds }),
});
if (!res.ok) {
  console.error(`Запис у backup_log не вдався: HTTP ${res.status}`);
  process.exit(1);
}
console.log("Копію записано в журнал.");
