"use client";

import { EditableCard } from "@/components/Editable";
import { saveMonthlyGoal } from "@/features/stats/goal-action";
import { uk } from "@/i18n/uk";

export function GoalForm({ initial }: { initial: string }) {
  return (
    <EditableCard
      label={uk.goal.label}
      value={initial}
      suffix={` ${uk.library.hours}`}
      emptyText={uk.goal.none}
      inputMode="decimal"
      maxLength={6}
      placeholder={uk.goal.placeholder}
      hint={uk.goal.hint}
      onSave={async (v) => {
        const r = await saveMonthlyGoal(v);
        if ("error" in r) return r.error;
      }}
    />
  );
}
