"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setShelf, updateCover } from "@/features/games/actions";
import { resizeImage } from "@/features/games/image";
import { refreshMetadata } from "@/features/games/refresh-action";
import type { Shelf } from "@/features/games/types";
import { uk } from "@/i18n/uk";

const SHELVES: Shelf[] = ["library", "backlog", "wishlist"];

const Row = "flex min-h-11 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-surface-2 active:bg-surface-2 disabled:opacity-50";

/** Меню «⋯» гри: усе другорядне (редагування, статистика, обкладинка, полиця, оновлення даних) в одному місці. */
export function GameMenu({ gameId, shelf }: { gameId: string; shelf: Shelf }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<Shelf>(shelf);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function changeShelf(next: Shelf) {
    if (next === value) return;
    const prev = value;
    setValue(next);
    start(async () => {
      const r = await setShelf(gameId, next);
      if (r?.error) {
        setValue(prev);
        setMsg({ ok: false, text: r.error });
      } else {
        setMsg({ ok: true, text: next === "library" && prev === "wishlist" ? uk.shelf.boughtDone : uk.refresh.saved });
        router.refresh();
      }
    });
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={uk.game.menu}
        onClick={() => setOpen((v) => !v)}
        className="btn size-11 !min-h-11 !px-0"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
          <circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" />
        </svg>
      </button>

      {open && (
        <div role="menu" className="anim-in absolute right-0 top-12 z-30 w-72 origin-top-right overflow-hidden rounded-card border border-line bg-surface py-1 shadow-xl">
          <Link role="menuitem" href={`/games/${gameId}/edit`} className={Row}>
            <span aria-hidden="true">✎</span>{uk.game.edit}
          </Link>
          <Link role="menuitem" href={`/stats/games/${gameId}`} className={Row}>
            <span aria-hidden="true">▥</span>{uk.game.gameStatsLink}
          </Link>
          <label role="menuitem" className={`${Row} cursor-pointer`}>
            <span aria-hidden="true">▣</span>{uk.game.changePhoto}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={pending}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setMsg(null);
                start(async () => {
                  try {
                    const blob = await resizeImage(file);
                    const fd = new FormData();
                    fd.set("cover", blob, "cover.jpg");
                    const res = await updateCover(gameId, fd);
                    if (res?.error) setMsg({ ok: false, text: res.error });
                    else {
                      setMsg({ ok: true, text: uk.refresh.saved });
                      router.refresh();
                    }
                  } catch {
                    setMsg({ ok: false, text: uk.newGame.photoInvalid });
                  }
                });
              }}
            />
          </label>
          <button
            role="menuitem"
            type="button"
            className={Row}
            disabled={pending}
            onClick={() => {
              setMsg(null);
              start(async () => {
                const r = await refreshMetadata(gameId);
                setMsg("error" in r ? { ok: false, text: r.error } : { ok: true, text: r.message });
                if (!("error" in r)) router.refresh();
              });
            }}
          >
            <span aria-hidden="true">⟳</span>{pending ? uk.refresh.working : uk.refresh.button}
          </button>

          <div className="mt-1 border-t border-line px-4 pb-2 pt-3">
            <p className="mb-2 text-sm text-muted">{uk.shelf.label}</p>
            <div className="flex gap-1 rounded-field bg-surface-2 p-1" role="radiogroup" aria-label={uk.shelf.label}>
              {SHELVES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={value === s}
                  disabled={pending}
                  onClick={() => changeShelf(s)}
                  className={`min-h-10 flex-1 rounded-field px-1 text-sm font-semibold transition-colors ${value === s ? "bg-accent-strong text-white" : "text-muted hover:text-text"}`}
                >
                  {uk.shelf[s]}
                </button>
              ))}
            </div>
          </div>
          {msg && <p role={msg.ok ? "status" : "alert"} className={`anim-fade px-4 pb-3 text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
        </div>
      )}
    </div>
  );
}
