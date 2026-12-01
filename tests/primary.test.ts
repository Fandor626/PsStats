import assert from "node:assert/strict";
import { test } from "node:test";
import { effectivePrimary, type PrimaryCandidate } from "../src/domain/primary.ts";

const p = (id: string, status: PrimaryCandidate["status"], totalSeconds: number, createdAt = "2026-01-01"): PrimaryCandidate => ({ id, status, totalSeconds, createdAt });

test("без пройдених основного немає", () => {
  assert.equal(effectivePrimary([p("a", "in_progress", 100), p("b", "abandoned", 50)], null), null);
});
test("за замовчуванням — найшвидше з пройдених", () => {
  const r = effectivePrimary([p("a", "completed", 7200), p("b", "completed", 3600), p("c", "in_progress", 10)], null);
  assert.equal(r?.id, "b");
});
test("рівність → раніше створене", () => {
  const r = effectivePrimary([p("a", "completed", 3600, "2026-02-01"), p("b", "completed", 3600, "2026-01-01")], null);
  assert.equal(r?.id, "b");
});
test("явний вибір має перевагу, навіть якщо не пройдено", () => {
  const r = effectivePrimary([p("a", "completed", 100), p("b", "in_progress", 9000)], "b");
  assert.equal(r?.id, "b");
});
test("явний вибір зниклого проходження ігнорується", () => {
  assert.equal(effectivePrimary([p("a", "completed", 100)], "ghost")?.id, "a");
});

import { diffToStory } from "../src/domain/primary.ts";
test("різниця з сюжетом", () => {
  assert.equal(diffToStory(12 * 3600, 10), 7200);
  assert.equal(diffToStory(8 * 3600, 10), -7200);
  assert.equal(diffToStory(3600, null), null);
});
