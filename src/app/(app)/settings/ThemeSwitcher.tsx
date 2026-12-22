"use client";

import { useState, useTransition } from "react";
import { setTheme } from "@/features/settings/theme-action";
import { THEMES, type Theme } from "@/features/settings/theme";
import { uk } from "@/i18n/uk";

/** Перемикач теми: застосовується миттєво, зберігається в акаунті. */
export function ThemeSwitcher({ initial }: { initial: Theme }) {
  const [theme, setLocal] = useState<Theme>(initial);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  function pick(next: Theme) {
    const prev = theme;
    setLocal(next);
    setError(false);
    document.documentElement.dataset.theme = next;
    start(async () => {
      const r = await setTheme(next);
      if ("error" in r && r.error === "invalid") {
        setLocal(prev);
        document.documentElement.dataset.theme = prev;
      } else if ("error" in r) setError(true);
    });
  }

  return (
    <div>
      <span className="label" id="theme-label">{uk.theme.label}</span>
      <div role="radiogroup" aria-labelledby="theme-label" className="flex gap-1 rounded-field bg-surface-2 p-1">
        {THEMES.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            disabled={pending}
            onClick={() => pick(t)}
            className={`min-h-11 flex-1 rounded-field px-2 text-sm font-semibold ${theme === t ? "bg-accent-strong text-white" : "text-muted hover:text-text"}`}
          >
            {uk.theme[t]}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-warn">{uk.theme.notSynced}</p>}
    </div>
  );
}
