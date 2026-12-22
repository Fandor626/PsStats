"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { uk } from "@/i18n/uk";

const items = [
  { href: "/", label: uk.nav.library, match: (p: string) => p === "/" || p.startsWith("/games") },
  { href: "/stats", label: uk.nav.stats, match: (p: string) => p.startsWith("/stats") },
  { href: "/settings", label: uk.nav.settings, match: (p: string) => p.startsWith("/settings") },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-surface-2 bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-3xl md:max-w-4xl">
        {items.map((i) => {
          const active = i.match(path);
          return (
            <li key={i.href} className="flex-1">
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 items-center justify-center text-sm font-semibold ${active ? "text-accent" : "text-muted"}`}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
