"use client";

import { useState, useTransition } from "react";
import { saveMonthlyGoal } from "@/features/stats/goal-action";
import { uk } from "@/i18n/uk";

export function GoalForm({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const r = await saveMonthlyGoal(value);
          setMsg("error" in r ? { ok: false, text: r.error } : { ok: true, text: uk.playthrough.saved });
        });
      }}
    >
      <label className="label" htmlFor="goal">{uk.goal.label}</label>
      <div className="flex gap-2">
        <input id="goal" inputMode="decimal" className="field num" value={value} onChange={(e) => setValue(e.target.value)} placeholder={uk.goal.placeholder} />
        <button className="btn" disabled={pending} aria-busy={pending}>{uk.goal.save}</button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
    </form>
  );
}
