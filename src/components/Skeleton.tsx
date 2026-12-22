/** Будівельні блоки скелетонів: форма, а не вміст, щоб перехід не «блимав» чужим екраном. */
export const Sk = ({ className = "" }: { className?: string }) => (
  <div aria-hidden="true" className={`animate-pulse rounded-card bg-surface-2/60 ${className}`} />
);

export function SkeletonPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-busy="true" aria-label="Завантаження">
      {children}
    </div>
  );
}
