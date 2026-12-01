import { formatDuration } from "@/domain/time";
import { uk } from "@/i18n/uk";

export function monthLabel(ym: string) {
  const [y, m] = ym.split("-");
  return `${uk.stats.months[Number(m) - 1]} ${y}`;
}

export function DiffText({ seconds }: { seconds: number }) {
  if (Math.abs(seconds) < 60) return <span className="text-muted">{uk.stats.same}</span>;
  return (
    <span className={seconds > 0 ? "text-warn" : "text-success"}>
      {seconds > 0 ? "+" : "−"}{formatDuration(Math.abs(seconds))} {seconds > 0 ? uk.stats.slower : uk.stats.faster}
    </span>
  );
}
