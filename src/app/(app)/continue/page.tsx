import { redirect } from "next/navigation";
import { requireUser } from "@/server/supabase";

/** Ярлик PWA «Додати сесію»: відкриває останню гру, в яку грали, одразу з формою сесії. */
export default async function ContinuePage() {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("game_totals")
    .select("game_id")
    .not("last_played_at", "is", null)
    .order("last_played_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  redirect(data ? `/games/${data.game_id}?add=1` : "/");
}
