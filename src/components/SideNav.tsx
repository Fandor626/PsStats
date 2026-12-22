"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { uk } from "@/i18n/uk";
import { NAV_ITEMS } from "./BottomNav";

/** Бічна навігація для ПК (від lg); на телефоні замість неї нижня панель. */
export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label={uk.nav.label} className="fixed inset-y-0 left-0 z-10 hidden w-60 flex-col gap-1 border-r border-line bg-surface p-4 lg:flex">
      <span className="mb-4 px-3 pt-2 text-xl font-bold">{uk.appName}</span>
      {NAV_ITEMS.map((i) => {
        const active = i.match(path);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-field px-3 font-semibold ${active ? "bg-surface-2 text-accent" : "text-muted hover:bg-surface-2 hover:text-text"}`}
          >
            {i.icon}
            {i.label}
          </Link>
        );
      })}
      <Link href="/games/new" className="btn btn-primary mt-4">+ {uk.library.add}</Link>
    </nav>
  );
}
