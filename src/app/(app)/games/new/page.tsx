import Link from "next/link";
import { uk } from "@/i18n/uk";
import { NewGameForm } from "./NewGameForm";

export default function NewGamePage() {
  return (
    <main className="flex flex-col gap-4">
      <Link href="/" className="text-accent">← {uk.game.back}</Link>
      <h1 className="text-[28px] font-bold">{uk.newGame.title}</h1>
      <NewGameForm />
    </main>
  );
}
