export type PlaythroughStatus = "in_progress" | "completed" | "abandoned";

export type Game = {
  id: string;
  title: string;
  developer: string | null;
  publisher: string | null;
  description: string | null;
  story_hours: number | null;
  cover_path: string | null;
  rating: number | null; // 1..6, 6 = улюблена (AD-9)
  review: string | null;
  metadata_source: "rawg" | "ai_estimate" | "url" | "manual";
  cover_url: string | null;
  rawg_id: number | null;
  released_year: number | null;
  genres: string[];
  platforms: string[];
  shelf: Shelf;
  price_uah: number | null;
  field_sources: Record<string, FieldSource>;
  source_url: string | null;
  created_at: string;
};

export type Platform = "ps4" | "ps5" | "pc" | "switch" | "xbox" | "other";
export const PLATFORMS: Platform[] = ["ps4", "ps5", "pc", "switch", "xbox", "other"];
export const isPlatform = (v: unknown): v is Platform => typeof v === "string" && (PLATFORMS as string[]).includes(v);

export type Shelf = "library" | "backlog" | "wishlist";
export const SHELVES: Shelf[] = ["library", "backlog", "wishlist"];

export type FieldSource = "rawg" | "ai_estimate" | "url" | "manual";

/** Дані, якими екран «Нова гра» предзаповнено; сервер порівнює з ними, щоб порахувати ручні правки. */
export type Prefill = {
  source: "rawg" | "url" | "manual";
  sourceUrl: string | null;
  title: string;
  developer: string;
  publisher: string;
  description: string;
  coverUrl: string | null;
  storyHours: string; // порожньо, якщо немає
  storyHoursSource: "ai_estimate" | null;
  rawgPlaytime: number | null;
  rawgId: number | null;
  releasedYear: number | null;
  genres: string[];
  platforms: string[];
  aiStatus: "ok" | "cached" | "unavailable" | "limit" | "disabled" | null;
};

export const emptyPrefill: Prefill = {
  source: "manual", sourceUrl: null, title: "", developer: "", publisher: "", description: "",
  coverUrl: null, storyHours: "", storyHoursSource: null, rawgPlaytime: null, rawgId: null, releasedYear: null,
  genres: [], platforms: [], aiStatus: null,
};

export type Playthrough = {
  id: string;
  game_id: string;
  name: string | null;
  status: PlaythroughStatus;
  note: string | null;
  platform: Platform;
  completed_at: string | null;
  created_at: string;
};

export type LibraryGame = Pick<Game, "id" | "title" | "rating" | "cover_path" | "cover_url" | "created_at" | "price_uah"> & {
  playthroughs: Pick<Playthrough, "id" | "status" | "created_at">[];
  coverUrl: string | null;
  totalSeconds: number;
  lastPlayedAt: string | null;
};

export const COVER_MAX_BYTES = 4 * 1024 * 1024;
export const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type Session = {
  id: string;
  playthrough_id: string;
  started_at: string;
  ended_at: string;
  duration_seconds: number;
  comment: string | null;
};
