import { buildHeatmap } from "@/domain/heatmap";
import { dateToLocal, formatDuration } from "@/domain/time";
import { uk } from "@/i18n/uk";

const LEVEL = ["bg-surface-2", "bg-success/25", "bg-success/50", "bg-success/75", "bg-success"] as const;

/** Теплокарта днів: стовпець = тиждень, рядок = день тижня (пн зверху). */
export function Heatmap({ days }: { days: { day: string; seconds: number }[] }) {
  const grid = buildHeatmap(days, dateToLocal(new Date()).slice(0, 10), 26);
  return (
    <div className="overflow-x-auto" role="img" aria-label={uk.stats.heatmap}>
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
        {grid.flat().map((c) => (
          <div
            key={c.day}
            title={c.future ? undefined : `${c.day}: ${formatDuration(c.seconds)}`}
            className={`size-3.5 rounded-sm ${c.future ? "opacity-0" : LEVEL[c.level]}`}
          />
        ))}
      </div>
    </div>
  );
}
