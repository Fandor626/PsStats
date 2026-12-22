// Офлайн-черга записів сесій (чиста логіка; сховище підключає клієнт).
export type QueuedSession = {
  clientId: string;
  payload: Record<string, unknown>;
  createdAt: number;
  failed?: boolean; // сервер відхилив запис (помилка вводу), потрібне рішення власника
};

export function enqueue(list: QueuedSession[], item: QueuedSession): QueuedSession[] {
  // Той самий clientId не додаємо вдруге (повторне натискання «Зберегти»).
  return list.some((i) => i.clientId === item.clientId) ? list : [...list, item];
}

export const removeFromQueue = (list: QueuedSession[], clientId: string): QueuedSession[] =>
  list.filter((i) => i.clientId !== clientId);

export const markFailed = (list: QueuedSession[], clientId: string): QueuedSession[] =>
  list.map((i) => (i.clientId === clientId ? { ...i, failed: true } : i));

/** Розбір із localStorage: сміття й чужі формати відкидаються, ніколи не кидає. */
export function parseQueue(raw: string | null): QueuedSession[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (i): i is QueuedSession =>
        i && typeof i.clientId === "string" && typeof i.createdAt === "number" && i.payload && typeof i.payload === "object",
    );
  } catch {
    return [];
  }
}

/** Мережева помилка (запит не дійшов), на відміну від відповіді сервера з помилкою. */
export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return e instanceof TypeError;
}
