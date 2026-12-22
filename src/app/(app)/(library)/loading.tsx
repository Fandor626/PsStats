import { Sk, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <Sk className="h-8 w-1/2" />
      <Sk className="h-11" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 8 }).map((_, i) => <Sk key={i} className="aspect-[3/4]" />)}
      </div>
    </SkeletonPage>
  );
}
