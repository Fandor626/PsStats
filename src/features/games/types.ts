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
  created_at: string;
};

export type Playthrough = {
  id: string;
  game_id: string;
  name: string | null;
  status: PlaythroughStatus;
  note: string | null;
  created_at: string;
};

export type LibraryGame = Pick<Game, "id" | "title" | "rating" | "cover_path" | "created_at"> & {
  playthroughs: Pick<Playthrough, "status" | "created_at">[];
  coverUrl: string | null;
};

export const COVER_MAX_BYTES = 4 * 1024 * 1024;
export const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"];
