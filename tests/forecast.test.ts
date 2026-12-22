import assert from "node:assert/strict";
import { test } from "node:test";
import { forecastCompletion, weeksToFinish } from "../src/domain/forecast.ts";

const now = Date.parse("2026-12-22T12:00:00Z");
const day = 86400_000;

test("немає тривалості сюжету", () => {
  assert.equal(forecastCompletion({ storyHours: null, playedSeconds: 0, sessions: [], now }).kind, "unknown");
});

test("вже пройдено за часом", () => {
  assert.equal(forecastCompletion({ storyHours: 10, playedSeconds: 36000, sessions: [], now }).kind, "done");
});

test("темп і дата", () => {
  const f = forecastCompletion({
    storyHours: 20,
    playedSeconds: 10 * 3600,
    sessions: [{ startedAt: new Date(now - 3 * day).toISOString(), durationSeconds: 8 * 3600 }],
    now,
  });
  assert.equal(f.kind, "estimate");
  if (f.kind === "estimate") {
    assert.equal(f.hoursPerWeek, 2);
    assert.equal(f.weeks, 5);
  }
});

test("старі сесії не дають темпу", () => {
  const f = forecastCompletion({ storyHours: 20, playedSeconds: 3600, sessions: [{ startedAt: new Date(now - 60 * day).toISOString(), durationSeconds: 36000 }], now });
  assert.equal(f.kind, "unknown");
});

test("weeksToFinish", () => {
  assert.equal(weeksToFinish(10, 5), 2);
  assert.equal(weeksToFinish(10, 0), null);
});
