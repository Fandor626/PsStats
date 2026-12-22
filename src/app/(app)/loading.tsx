export default function Loading() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-busy="true" aria-label="Завантаження">
      <div className="h-8 w-1/2 animate-pulse rounded-field bg-surface" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-card bg-surface" />
        ))}
      </div>
    </div>
  );
}
