import assert from "node:assert/strict";
import { test } from "node:test";
import { chunk, fetchAll, prepareRows, summarize } from "../scripts/lib.mjs";

test("prepareRows: прибирає згенеровані колонки, міняє власника, обнуляє основне проходження", () => {
  const s = prepareRows("sessions", [{ id: "1", user_id: "old", duration_seconds: 60, started_at: "a" }], "new");
  assert.deepEqual(s, [{ id: "1", user_id: "new", started_at: "a" }]);
  const g = prepareRows("games", [{ id: "g", user_id: "old", primary_playthrough_id: "p" }], "new");
  assert.equal(g[0].primary_playthrough_id, null);
  assert.equal(g[0].user_id, "new");
});

test("summarize: сума секунд сесій без дедублікації", () => {
  const tables = {
    games: [{}], playthroughs: [{}, {}], ai_estimates: [], settings: [],
    sessions: [
      { started_at: "2026-12-01T15:00:00Z", ended_at: "2026-12-01T16:00:00Z" },
      { started_at: "2026-12-01T15:30:00Z", ended_at: "2026-12-01T16:30:00Z" },
    ],
  };
  assert.deepEqual(summarize(tables), { counts: { games: 1, playthroughs: 2, sessions: 2, ai_estimates: 0, settings: 0 }, sessionSeconds: 7200 });
});

test("chunk ділить на частини", () => {
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});

test("fetchAll збирає кілька сторінок", async () => {
  const pages = [Array.from({ length: 1000 }, (_, i) => ({ id: i })), [{ id: 1000 }]];
  let n = 0;
  const fake = async () => ({ ok: true, json: async () => pages[n++] });
  const rows = await fetchAll("https://x.test", "k", "games", fake);
  assert.equal(rows.length, 1001);
});

test("fetchAll падає на помилці HTTP без витоку ключа", async () => {
  const fake = async () => ({ ok: false, status: 401 });
  await assert.rejects(() => fetchAll("https://x.test", "SECRET", "games", fake), (e) => !String(e.message).includes("SECRET"));
});
