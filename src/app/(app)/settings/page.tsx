import { signOut } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

export default function SettingsPage() {
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-[28px] font-bold">{uk.settings.title}</h1>
      <form action={signOut}>
        <button className="btn">{uk.settings.signOut}</button>
      </form>
      <p className="text-sm text-muted">{uk.settings.exportSoon}</p>
    </main>
  );
}
