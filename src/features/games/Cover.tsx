/** Обкладинка або кольорове поле з ініціалами (EXPERIENCE: «Фото обкладинки»). */
export function Cover({ title, url, className = "" }: { title: string; url: string | null; className?: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={300} height={400} loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  }
  let hash = 0;
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center text-2xl font-bold text-white ${className}`}
      style={{ background: `hsl(${hash} 45% 32%)` }}
    >
      {initials}
    </div>
  );
}
