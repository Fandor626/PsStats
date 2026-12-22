const DAY = 86400_000;

export type ForecastInput = {
  storyHours: number | null;
  /** Секунди, награні в основному проходженні. */
  playedSeconds: number;
  /** Сесії гри: початок і тривалість, с. */
  sessions: { startedAt: string; durationSeconds: number }[];
  now?: number;
};

export type Forecast =
  | { kind: "done" }
  | { kind: "unknown" }
  | { kind: "estimate"; remainingHours: number; hoursPerWeek: number; weeks: number; finishDate: Date };

/**
 * F7: прогноз завершення. Темп = години за останні 28 днів / 4 тижні; якщо в цей період нічого не грали,
 * темпу немає, і прогноз недоступний.
 */
export function forecastCompletion({ storyHours, playedSeconds, sessions, now = Date.now() }: ForecastInput): Forecast {
  if (storyHours == null || storyHours <= 0) return { kind: "unknown" };
  const remaining = storyHours - playedSeconds / 3600;
  if (remaining <= 0) return { kind: "done" };
  const recent = sessions.filter((s) => now - Date.parse(s.startedAt) <= 28 * DAY).reduce((a, s) => a + s.durationSeconds, 0);
  const hoursPerWeek = recent / 3600 / 4;
  if (hoursPerWeek < 0.25) return { kind: "unknown" };
  const weeks = remaining / hoursPerWeek;
  return { kind: "estimate", remainingHours: remaining, hoursPerWeek, weeks, finishDate: new Date(now + weeks * 7 * DAY) };
}

/** F8: скільки тижнів піде на гру за заданого темпу. */
export function weeksToFinish(remainingHours: number, hoursPerWeek: number): number | null {
  return hoursPerWeek > 0 ? remainingHours / hoursPerWeek : null;
}
