import assert from "node:assert/strict";
import { test } from "node:test";
import { buildHeatmap, levelFor, thresholdsOf, weekdayIndex } from "../src/domain/heatmap.ts";

test("понеділок — перший день тижня", () => {
  assert.equal(weekdayIndex("2026-12-21"), 0); // понеділок
  assert.equal(weekdayIndex("2026-12-27"), 6); // неділя
});

test("сітка: N тижнів по 7 днів, останній тиждень закінчується сьогодні (далі — майбутнє)", () => {
  const g = buildHeatmap([{ day: "2026-12-22", seconds: 3600 }], "2026-12-22", 4);
  assert.equal(g.length, 4);
  assert.ok(g.every((w) => w.length === 7));
  const last = g[3];
  assert.equal(last[0].day, "2026-12-21");
  assert.equal(last[1].day, "2026-12-22");
  assert.equal(last[1].seconds, 3600);
  assert.equal(last[1].future, false);
  assert.equal(last[2].future, true);
});

test("рівні за квантилями", () => {
  const th = thresholdsOf([600, 1200, 1800, 2400, 3000, 3600, 4200, 4800]);
  assert.equal(levelFor(0, th), 0);
  assert.equal(levelFor(600, th), 1);
  assert.equal(levelFor(4800, th), 4);
  assert.deepEqual(thresholdsOf([]), [0, 0, 0]);
});
