import { Sk, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <Sk className="h-8 w-1/3" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Sk key={i} className="h-20" />)}</div>
      <Sk className="h-28" />
      <Sk className="h-40" />
      <Sk className="h-40" />
    </SkeletonPage>
  );
}
