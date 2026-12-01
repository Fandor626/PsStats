// Чиста часова логіка (AD-2): початок і кінець — джерело істини (UTC), тривалість похідна.
// Жодних імпортів з UI чи бази: цей файл гоняють і на сервері, і в браузері, і в тестах.
export const KIEV_TZ = "Europe/Kiev";
export const LONG_SESSION_SECONDS = 24 * 3600;
export const MAX_SESSION_SECONDS = 30 * 24 * 3600;

export type Field = "start" | "end" | "duration";

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function parts(ms: number, tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    fmtCache.set(tz, f);
  }
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(new Date(ms))) if (p.type !== "literal") o[p.type] = Number(p.value);
  return o;
}

/** Зсув пояса в мс (локальний − UTC) у момент utcMs. */
function offsetMs(utcMs: number, tz: string): number {
  const base = utcMs - (((utcMs % 1000) + 1000) % 1000);
  const p = parts(base, tz);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - base;
}

/** "2026-12-01T16:30" у часовому поясі tz → момент часу (UTC). null, якщо рядок некоректний. */
export function localToDate(local: string, tz: string = KIEV_TZ): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  const check = new Date(naive);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || h > 23 || mi > 59) return null;
  const guess = naive - offsetMs(naive, tz);
  return new Date(naive - offsetMs(guess, tz));
}

/** Момент часу → "YYYY-MM-DDTHH:mm" у поясі tz (значення для <input type="datetime-local">). */
export function dateToLocal(date: Date, tz: string = KIEV_TZ): string {
  const p = parts(date.getTime(), tz);
  const z = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${z(p.year, 4)}-${z(p.month)}-${z(p.day)}T${z(p.hour)}:${z(p.minute)}`;
}

/** "01.12.2026 16:30" для списків. */
export function formatLocal(date: Date | string, tz: string = KIEV_TZ): string {
  const l = dateToLocal(typeof date === "string" ? new Date(date) : date, tz);
  return `${l.slice(8, 10)}.${l.slice(5, 7)}.${l.slice(0, 4)} ${l.slice(11)}`;
}

export type ResolveInput = {
  given: [Field, Field];
  start?: Date | null;
  end?: Date | null;
  durationSeconds?: number | null;
};

export type ResolveResult =
  | { ok: true; startedAt: Date; endedAt: Date; durationSeconds: number; warnLong: boolean }
  | { ok: false; error: "missing" | "end_before_start" | "invalid_duration" };

/** Будь-які два з трьох значень → третє (вимога 1). Перекриття між сесіями не перевіряються. */
export function resolveSession(input: ResolveInput): ResolveResult {
  const [a, b] = input.given;
  if (a === b) return { ok: false, error: "missing" };
  const has = (f: Field) => input.given.includes(f);
  const start = input.start ?? null;
  const end = input.end ?? null;
  const dur = input.durationSeconds ?? null;
  let s: Date, e: Date, d: number;

  if (has("start") && has("end")) {
    if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) return { ok: false, error: "missing" };
    if (end.getTime() <= start.getTime()) return { ok: false, error: "end_before_start" };
    s = start; e = end; d = Math.round((end.getTime() - start.getTime()) / 1000);
  } else if (has("start") && has("duration")) {
    if (!start || isNaN(start.getTime()) || dur === null) return { ok: false, error: "missing" };
    if (!(dur > 0)) return { ok: false, error: "invalid_duration" };
    d = Math.round(dur); s = start; e = new Date(start.getTime() + d * 1000);
  } else {
    if (!end || isNaN(end.getTime()) || dur === null) return { ok: false, error: "missing" };
    if (!(dur > 0)) return { ok: false, error: "invalid_duration" };
    d = Math.round(dur); e = end; s = new Date(end.getTime() - d * 1000);
  }
  if (d > MAX_SESSION_SECONDS) return { ok: false, error: "invalid_duration" };
  return { ok: true, startedAt: s, endedAt: e, durationSeconds: d, warnLong: d > LONG_SESSION_SECONDS };
}

/** 5400 → "1 г 30 хв"; 0 → "0 хв". */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds / 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} хв`;
  return m === 0 ? `${h} г` : `${h} г ${m} хв`;
}
