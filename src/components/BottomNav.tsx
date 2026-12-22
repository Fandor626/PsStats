"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { uk } from "@/i18n/uk";

const icon = (d: string) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export const NAV_ITEMS = [
  { href: "/", label: uk.nav.library, icon: icon("M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z"), match: (p: string) => p === "/" || p.startsWith("/games") },
  { href: "/stats", label: uk.nav.stats, icon: icon("M5 20V10M12 20V4M19 20v-7"), match: (p: string) => p.startsWith("/stats") },
  { href: "/settings", label: uk.nav.settings, icon: icon("M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"), match: (p: string) => p.startsWith("/settings") },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label={uk.nav.label} className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-3xl md:max-w-4xl">
        {NAV_ITEMS.map((i) => {
          const active = i.match(path);
          return (
            <li key={i.href} className="flex-1">
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${active ? "text-accent" : "text-muted hover:text-text"}`}
              >
                {i.icon}
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
