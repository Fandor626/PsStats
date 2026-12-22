"use client";

import { useEffect } from "react";
import { syncTheme } from "@/features/settings/theme-action";

/** Рендериться лише коли cookie з темою ще немає (новий пристрій): підтягує тему з акаунта. */
export function ThemeSync() {
  useEffect(() => {
    syncTheme().then((t) => { document.documentElement.dataset.theme = t; }).catch(() => {});
  }, []);
  return null;
}
