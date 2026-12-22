"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PencilButton, TextEditDialog } from "@/components/Editable";
import { renamePlaythrough } from "@/features/playthroughs/actions";
import { uk } from "@/i18n/uk";

/** Назва проходження з олівцем поруч: натискання відкриває вікно перейменування. */
export function PlaythroughTitle({ id, label, name }: { id: string; label: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-start justify-between gap-1">
        <h1 className="text-[28px] font-bold leading-tight">{label}</h1>
        <PencilButton label={uk.editDialog.editName} onClick={() => setOpen(true)} className="mt-0.5" />
      </div>
      {open && (
        <TextEditDialog
          title={uk.editDialog.playthrough}
          initial={name}
          maxLength={60}
          placeholder={uk.playthrough.namePlaceholder}
          onClose={() => setOpen(false)}
          onSave={async (v) => {
            const r = await renamePlaythrough(id, v);
            if ("error" in r) return r.error;
            router.refresh();
          }}
        />
      )}
    </>
  );
}
