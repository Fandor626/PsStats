import { uk } from "@/i18n/uk";

export default function StatsPage() {
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-[28px] font-bold">{uk.stats.title}</h1>
      <p className="text-muted">{uk.stats.soon}</p>
    </main>
  );
}
