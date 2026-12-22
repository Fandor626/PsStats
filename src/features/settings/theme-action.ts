"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/supabase";
import { isTheme, THEME_COOKIE, type Theme } from "./theme";

const ONE_YEAR = 60 * 60 * 24 * 365;

async function writeCookie(theme: Theme) {
  (await cookies()).set(THEME_COOKIE, theme, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
}

/** Зберігає тему в cookie (для першого кадру без блимання) і в налаштуваннях (для інших пристроїв). */
export async function setTheme(theme: string): Promise<{ ok: true } | { error: string }> {
  if (!isTheme(theme)) return { error: "invalid" };
  await writeCookie(theme);
  const { supabase } = await requireUser();
  const { error } = await supabase.from("settings").upsert({ theme });
  revalidatePath("/", "layout");
  return error ? { error: "db" } : { ok: true };
}

/** Для пристрою без cookie: бере тему з налаштувань акаунта й запам'ятовує її. */
export async function syncTheme(): Promise<Theme> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("settings").select("theme").maybeSingle();
  const theme: Theme = isTheme(data?.theme) ? data.theme : "system";
  await writeCookie(theme);
  return theme;
}
