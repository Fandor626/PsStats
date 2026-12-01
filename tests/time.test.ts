import assert from "node:assert/strict";
import { test } from "node:test";
import { dateToLocal, formatDuration, localToDate, resolveSession } from "../src/domain/time.ts";
import { sumSeconds } from "../src/domain/totals.ts";

const L = (s: string) => localToDate(s)!;
const iso = (d: Date) => d.toISOString();

test("локальний час Києва ↔ UTC (зима й літо)", () => {
  assert.equal(iso(L("2026-12-01T16:30")), "2026-12-01T14:30:00.000Z"); // UTC+2
  assert.equal(iso(L("2026-07-01T16:30")), "2026-07-01T13:30:00.000Z"); // UTC+3
  assert.equal(dateToLocal(new Date("2026-12-01T14:30:00Z")), "2026-12-01T16:30");
  assert.equal(localToDate("2026-02-30T10:00"), null);
  assert.equal(localToDate("сміття"), null);
});

test("початок + кінець → тривалість", () => {
  const r = resolveSession({ given: ["start", "end"], start: L("2026-12-01T15:00"), end: L("2026-12-01T16:30") });
  assert.ok(r.ok && r.durationSeconds === 5400 && !r.warnLong);
});

test("початок + тривалість → кінець", () => {
  const r = resolveSession({ given: ["start", "duration"], start: L("2026-12-01T15:00"), durationSeconds: 5400 });
  assert.ok(r.ok);
  if (r.ok) assert.equal(dateToLocal(r.endedAt), "2026-12-01T16:30");
});

test("кінець + тривалість → початок", () => {
  const r = resolveSession({ given: ["end", "duration"], end: L("2026-12-01T16:30"), durationSeconds: 5400 });
  assert.ok(r.ok);
  if (r.ok) assert.equal(dateToLocal(r.startedAt), "2026-12-01T15:00");
});

test("через північ — одна сесія на 2 години", () => {
  const r = resolveSession({ given: ["start", "end"], start: L("2026-12-01T23:00"), end: L("2026-12-02T01:00") });
  assert.ok(r.ok && r.durationSeconds === 7200);
});

test("перехід на літній час: 02:00–05:00 = 2 год (година «зникає»)", () => {
  const r = resolveSession({ given: ["start", "end"], start: L("2027-03-28T02:00"), end: L("2027-03-28T05:00") });
  assert.ok(r.ok && r.durationSeconds === 2 * 3600);
});

test("перехід на зимовий час: 23:00–05:00 = 7 год (година «повторюється»)", () => {
  const r = resolveSession({ given: ["start", "end"], start: L("2027-10-30T23:00"), end: L("2027-10-31T05:00") });
  assert.ok(r.ok && r.durationSeconds === 7 * 3600);
});

test("кінець не пізніше початку — помилка", () => {
  for (const end of ["2026-12-01T15:00", "2026-12-01T14:00"]) {
    const r = resolveSession({ given: ["start", "end"], start: L("2026-12-01T15:00"), end: L(end) });
    assert.deepEqual(r, { ok: false, error: "end_before_start" });
  }
});

test("нульова чи завелика тривалість — помилка; понад 24 год — лише попередження", () => {
  assert.deepEqual(resolveSession({ given: ["start", "duration"], start: L("2026-12-01T15:00"), durationSeconds: 0 }), { ok: false, error: "invalid_duration" });
  assert.deepEqual(resolveSession({ given: ["start", "duration"], start: L("2026-12-01T15:00"), durationSeconds: 99 * 86400 }), { ok: false, error: "invalid_duration" });
  const r = resolveSession({ given: ["start", "duration"], start: L("2026-12-01T15:00"), durationSeconds: 30 * 3600 });
  assert.ok(r.ok && r.warnLong);
});

test("відсутні значення", () => {
  assert.deepEqual(resolveSession({ given: ["start", "end"], start: L("2026-12-01T15:00") }), { ok: false, error: "missing" });
  assert.deepEqual(resolveSession({ given: ["start", "start"] }), { ok: false, error: "missing" });
});

test("суми: перекриті й збіжні сесії рахуються окремо", () => {
  const a = { durationSeconds: 3600 }; // 15:00–16:00
  const b = { durationSeconds: 3600 }; // 15:30–16:30 (перетин)
  const c = { durationSeconds: 3600 }; // збіг із a в іншому проходженні
  assert.equal(sumSeconds([a, b, c]), 3 * 3600);
});

test("форматування тривалості", () => {
  assert.equal(formatDuration(0), "0 хв");
  assert.equal(formatDuration(1800), "30 хв");
  assert.equal(formatDuration(3600), "1 г");
  assert.equal(formatDuration(5400), "1 г 30 хв");
  assert.equal(formatDuration(24 * 3600 + 600), "24 г 10 хв");
});
