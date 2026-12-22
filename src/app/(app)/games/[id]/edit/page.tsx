import Link from "next/link";
import { getGame } from "@/features/games/queries";
import { uk } from "@/i18n/uk";
import { EditGameForm } from "./EditGameForm";

export default async function EditGamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { game } = await getGame(id);
  return (
    <main className="flex max-w-2xl flex-col gap-6">
      <Link href={`/games/${game.id}`} className="text-accent">← {uk.game.back}</Link>
      <h1 className="text-[28px] font-bold">{uk.game.editTitle}</h1>
      <EditGameForm game={{
        id: game.id,
        title: game.title,
        developer: game.developer ?? "",
        publisher: game.publisher ?? "",
        description: game.description ?? "",
        storyHours: game.story_hours === null ? "" : String(game.story_hours),
        price: game.price_uah === null || game.price_uah === undefined ? "" : String(game.price_uah),
      }} />
    </main>
  );
}
