"use client";

import { EditableCard } from "@/components/Editable";
import { saveReview } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

export function ReviewForm({ gameId, initial }: { gameId: string; initial: string }) {
  return (
    <EditableCard
      label={uk.game.review}
      value={initial}
      emptyText={uk.game.reviewEmpty}
      multiline
      rows={6}
      maxLength={10000}
      placeholder={uk.game.reviewPlaceholder}
      onSave={async (v) => {
        const r = await saveReview(gameId, v);
        if (r?.error) return r.error;
      }}
    />
  );
}
