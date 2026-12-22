import { signOut } from "@/features/games/actions";
import { uk } from "@/i18n/uk";
import { formatLocal } from "@/domain/time";
import { requireUser } from "@/server/supabase";
import { cookies } from "next/headers";
import { isTheme, THEME_COOKIE } from "@/features/settings/theme";
import { GoalForm } from "./GoalForm";
import { ThemeSwitcher } from "./ThemeSwitcher";

export const metadata = { title: uk.settings.title };

export default async function SettingsPage() {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("backup_log")
    .select("created_at,counts,session_seconds")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: settings } = await supabase.from("settings").select("monthly_goal_hours").maybeSingle();
  const cookieTheme = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(cookieTheme) ? cookieTheme : "system";
  const ageDays = data ? (Date.now() - Date.parse(data.created_at)) / 86400000 : null;
  const counts = (data?.counts ?? {}) as Record<string, number>;

  return (
    <main className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-[28px] font-bold">{uk.settings.title}</h1>

      <section className="flex flex-col gap-1 rounded-card bg-surface p-4">
        <h2 className="text-xl font-semibold">{uk.settings.backup}</h2>
        {data ? (
          <>
            <p className="num">{uk.settings.backupLast}: {formatLocal(data.created_at)}</p>
            <p className="text-sm text-muted">{uk.settings.backupRows(counts.games ?? 0, counts.playthroughs ?? 0, counts.sessions ?? 0)}</p>
            {ageDays !== null && ageDays > 10 && <p role="alert" className="text-warn">{uk.settings.backupStale}</p>}
          </>
        ) : (
          <p className="text-warn">{uk.settings.backupNone}</p>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded-card bg-surface p-4">
        <h2 className="text-xl font-semibold">{uk.settings.exportTitle}</h2>
        <p className="text-sm text-muted">{uk.settings.exportText}</p>
        <a href="/export" download className="btn w-fit">{uk.settings.exportCsv}</a>
      </section>

      <section className="rounded-card bg-surface p-4">
        <ThemeSwitcher initial={theme} />
      </section>

      <section className="rounded-card bg-surface p-4">
        <GoalForm initial={settings?.monthly_goal_hours != null ? String(settings.monthly_goal_hours) : ""} />
      </section>

      <form action={signOut}>
        <button className="btn">{uk.settings.signOut}</button>
      </form>
    </main>
  );
}
