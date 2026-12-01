import { BottomNav } from "@/components/BottomNav";
import { requireUser } from "@/server/supabase";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-4">{children}</div>
      <BottomNav />
    </>
  );
}
