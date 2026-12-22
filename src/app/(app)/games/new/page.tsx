import { BackLink } from "@/components/BackLink";
import { uk } from "@/i18n/uk";
import { NewGameForm } from "./NewGameForm";

export const metadata = { title: uk.newGame.title };

export default function NewGamePage() {
  return (
    <main className="flex max-w-2xl flex-col gap-4">
      <BackLink fallback="/">{uk.game.back}</BackLink>
      <h1 className="text-[28px] font-bold">{uk.newGame.title}</h1>
      <NewGameForm />
    </main>
  );
}
