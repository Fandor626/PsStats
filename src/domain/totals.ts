// INV-1 / AD-3: суми — прості суми. Збіжні й перекриті сесії НЕ склеюються.
export const sumSeconds = (items: { durationSeconds: number }[]): number =>
  items.reduce((acc, s) => acc + s.durationSeconds, 0);
