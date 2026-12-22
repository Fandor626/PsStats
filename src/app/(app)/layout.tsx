import { cookies } from "next/headers";
import { BottomNav } from "@/components/BottomNav";
import { RouteProgress } from "@/components/RouteProgress";
import { SideNav } from "@/components/SideNav";
import { SyncQueue } from "@/components/SyncQueue";
import { ThemeSync } from "@/components/ThemeSync";
import { THEME_COOKIE } from "@/features/settings/theme";
import { TimerHost } from "@/components/TimerHost";
import { getActiveTimer } from "@/features/games/queries";
import { uk } from "@/i18n/uk";
import { requireUser } from "@/server/supabase";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [, timer] = await Promise.all([requireUser(), getActiveTimer()]);
  const needsThemeSync = !(await cookies()).get(THEME_COOKIE);
  return (
    <>
      <RouteProgress />
      {needsThemeSync && <ThemeSync />}
      <a href="#content" className="sr-only z-50 rounded-field bg-accent-strong px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {uk.nav.skip}
      </a>
      <SideNav />
      <div className="lg:pl-60">
        <div
          id="content"
          tabIndex={-1}
          className={`mx-auto max-w-3xl px-4 pt-4 outline-none md:max-w-4xl lg:max-w-5xl lg:px-8 lg:pt-8 lg:pb-24 ${timer ? "pb-44" : "pb-24"}`}
        >
          {children}
        </div>
      </div>
      <SyncQueue />
      <TimerHost timer={timer ? { startedAt: timer.startedAt, pausedAt: timer.pausedAt, accumulatedSeconds: timer.accumulatedSeconds, gameId: timer.gameId, gameTitle: timer.gameTitle } : null} />
      <BottomNav />
    </>
  );
}
