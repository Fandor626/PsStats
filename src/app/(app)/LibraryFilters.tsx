"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { uk } from "@/i18n/uk";

const DEFAULTS = { sort: "recent", status: "all", shelf: "all" } as const;

/** Фільтри бібліотеки: застосовуються одразу (без кнопки), пошук із затримкою. */
export function LibraryFilters() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sort = params.get("sort") ?? DEFAULTS.sort;
  const status = params.get("status") ?? DEFAULTS.status;
  const shelf = params.get("shelf") ?? DEFAULTS.shelf;
  const dirty = !!(params.get("q") || sort !== DEFAULTS.sort || status !== DEFAULTS.status || shelf !== DEFAULTS.shelf);

  // Якщо адресу змінили ззовні (назад, «Скинути»), синхронізуємо поле пошуку.
  useEffect(() => setQ(params.get("q") ?? ""), [params]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function apply(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === "" || v === (DEFAULTS as Record<string, string>)[k]) sp.delete(k);
      else sp.set(k, v);
    }
    const qs = sp.toString();
    start(() => router.replace(qs ? `${path}?${qs}` : path, { scroll: false }));
  }

  function onSearch(v: string) {
    setQ(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ q: v.trim() }), 350);
  }

  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); if (timer.current) clearTimeout(timer.current); apply({ q: q.trim() }); }}
      className={`grid grid-cols-3 gap-2 sm:flex sm:items-center ${pending ? "opacity-80" : ""}`}
    >
      <div className="relative col-span-3 sm:min-w-48 sm:flex-1">
        <input
          name="q"
          type="search"
          value={q}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={uk.library.searchPlaceholder}
          aria-label={uk.library.searchPlaceholder}
          className="field pr-10 [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            aria-label={uk.library.clearSearch}
            onClick={() => { setQ(""); if (timer.current) clearTimeout(timer.current); apply({ q: "" }); }}
            className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-field text-xl text-muted hover:text-text"
          >
            ×
          </button>
        )}
      </div>

      <select value={sort} onChange={(e) => apply({ sort: e.target.value })} aria-label={uk.library.sort} className="field min-w-0 sm:w-auto">
        <option value="recent">{uk.library.sortRecent}</option>
        <option value="played">{uk.library.sortPlayed}</option>
        <option value="title">{uk.library.sortTitle}</option>
        <option value="rating">{uk.library.sortRating}</option>
      </select>
      <select value={status} onChange={(e) => apply({ status: e.target.value })} aria-label={uk.library.filterStatus} className="field min-w-0 sm:w-auto">
        <option value="all">{uk.library.filterAll}</option>
        <option value="in_progress">{uk.library.status.in_progress}</option>
        <option value="completed">{uk.library.status.completed}</option>
        <option value="abandoned">{uk.library.status.abandoned}</option>
      </select>
      <select value={shelf} onChange={(e) => apply({ shelf: e.target.value })} aria-label={uk.shelf.label} className="field min-w-0 sm:w-auto">
        <option value="all">{uk.shelf.filterAll}</option>
        <option value="library">{uk.shelf.library}</option>
        <option value="backlog">{uk.shelf.backlog}</option>
        <option value="wishlist">{uk.shelf.wishlist}</option>
      </select>

      {dirty && (
        <button type="button" onClick={() => { if (timer.current) clearTimeout(timer.current); setQ(""); start(() => router.replace(path, { scroll: false })); }} className="col-span-3 min-h-11 text-sm font-semibold text-accent sm:col-span-1 sm:whitespace-nowrap">
          {uk.library.resetFilters}
        </button>
      )}
    </form>
  );
}
