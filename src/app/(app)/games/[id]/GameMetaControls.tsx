"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setShelf } from "@/features/games/actions";
import { refreshMetadata } from "@/features/games/refresh-action";
import { uk } from "@/i18n/uk";

export function GameMetaControls({ gameId, shelf }: { gameId: string; shelf: "library" | "backlog" | "wishlist" }) {
  const router = useRouter();
  const [value, setValue] = useState(shelf);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="label" htmlFor="shelf">{uk.shelf.label}</label>
          <select
            id="shelf"
            className="field w-auto"
            value={value}
            disabled={pending}
            onChange={(e) => {
              const next = e.target.value as typeof value;
              const prev = value;
              setValue(next);
              start(async () => {
                const r = await setShelf(gameId, next);
                if (r?.error) {
                  setValue(prev);
                  setMsg({ ok: false, text: r.error });
                } else router.refresh();
              });
            }}
          >
            <option value="library">{uk.shelf.library}</option>
            <option value="backlog">{uk.shelf.backlog}</option>
            <option value="wishlist">{uk.shelf.wishlist}</option>
          </select>
        </div>
        {value === "wishlist" && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending}
            onClick={() => {
              setValue("library");
              start(async () => {
                const r = await setShelf(gameId, "library");
                if (r?.error) {
                  setValue("wishlist");
                  setMsg({ ok: false, text: r.error });
                } else {
                  setMsg({ ok: true, text: uk.shelf.boughtDone });
                  router.refresh();
                }
              });
            }}
          >
            {uk.shelf.bought}
          </button>
        )}
        <button
          type="button"
          className="btn"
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
          {pending ? uk.refresh.working : uk.refresh.button}
        </button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
    </div>
  );
}
