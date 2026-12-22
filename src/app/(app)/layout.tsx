import { BottomNav } from "@/components/BottomNav";
import { SyncQueue } from "@/components/SyncQueue";
import { TimerHost } from "@/components/TimerHost";
import { getActiveTimer } from "@/features/games/queries";
import { requireUser } from "@/server/supabase";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [, timer] = await Promise.all([requireUser(), getActiveTimer()]);
  return (
    <>
      <div className={`mx-auto max-w-3xl px-4 md:max-w-4xl pt-4 ${timer ? "pb-44" : "pb-24"}`}>{children}</div>
      <SyncQueue />
      <TimerHost timer={timer ? { startedAt: timer.startedAt, gameId: timer.gameId, gameTitle: timer.gameTitle } : null} />
      <BottomNav />
    </>
  );
}
