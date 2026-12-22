// Теплокарта днів: сітка «тижні × 7 днів» за останні N тижнів, рівні 0–4 за квантилями.
export type HeatCell = { day: string; seconds: number; level: 0 | 1 | 2 | 3 | 4; future: boolean };

const DAY_MS = 86400000;
const toMs = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Понеділок як перший день тижня (0 = пн … 6 = нд). */
export const weekdayIndex = (day: string) => (new Date(toMs(day)).getUTCDay() + 6) % 7;

export function levelFor(seconds: number, thresholds: number[]): 0 | 1 | 2 | 3 | 4 {
  if (seconds <= 0) return 0;
  let level = 1;
  for (const t of thresholds) if (seconds > t) level++;
  return Math.min(level, 4) as 1 | 2 | 3 | 4;
}

/** Межі рівнів 1–4 за квантилями 25/50/75% ненульових днів. */
export function thresholdsOf(values: number[]): number[] {
  const v = values.filter((x) => x > 0).sort((a, b) => a - b);
  if (v.length === 0) return [0, 0, 0];
  const at = (q: number) => v[Math.min(v.length - 1, Math.floor(q * v.length))];
  return [at(0.25), at(0.5), at(0.75)];
}

/** Повертає масив тижнів (старіші першими); у кожному тижні рівно 7 клітинок від понеділка. */
export function buildHeatmap(days: { day: string; seconds: number }[], today: string, weeks = 26): HeatCell[][] {
  const bySecond = new Map(days.map((d) => [d.day, d.seconds]));
  const end = toMs(today);
  const lastWeekStart = end - weekdayIndex(today) * DAY_MS;
  const start = lastWeekStart - (weeks - 1) * 7 * DAY_MS;
  const th = thresholdsOf(days.map((d) => d.seconds));
  const grid: HeatCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const week: HeatCell[] = [];
    for (let i = 0; i < 7; i++) {
      const ms = start + (w * 7 + i) * DAY_MS;
      const day = toDay(ms);
      const seconds = bySecond.get(day) ?? 0;
      week.push({ day, seconds, level: levelFor(seconds, th), future: ms > end });
    }
    grid.push(week);
  }
  return grid;
}
