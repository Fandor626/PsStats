// AD-3 / OQ-1: основне проходження — явний вибір власника; якщо його немає,
// береться найшвидше з пройдених (найменше годин; за рівності — раніше створене).
export type PrimaryCandidate = {
  id: string;
  status: "in_progress" | "completed" | "abandoned";
  totalSeconds: number;
  createdAt: string;
};

export function effectivePrimary(items: PrimaryCandidate[], explicitId: string | null): PrimaryCandidate | null {
  const explicit = explicitId ? items.find((i) => i.id === explicitId) : undefined;
  if (explicit) return explicit;
  const done = items.filter((i) => i.status === "completed");
  if (done.length === 0) return null;
  return [...done].sort((a, b) => a.totalSeconds - b.totalSeconds || a.createdAt.localeCompare(b.createdAt))[0];
}

/** Різниця «основне проходження − сюжет» у секундах (додатне = довше за сюжет); null, якщо сюжету немає. */
export function diffToStory(primarySeconds: number, storyHours: number | null): number | null {
  return storyHours === null ? null : Math.round(primarySeconds - storyHours * 3600);
}
