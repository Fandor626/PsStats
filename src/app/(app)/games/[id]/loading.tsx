import { Sk, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <Sk className="h-6 w-24" />
      <div className="flex gap-4">
        <Sk className="aspect-[3/4] w-32 shrink-0" />
        <div className="flex flex-1 flex-col gap-3"><Sk className="h-9 w-3/4" /><Sk className="h-5 w-1/2" /><Sk className="h-11 w-full" /></div>
      </div>
      <div className="grid grid-cols-3 gap-2">{Array.from({ length: 3 }).map((_, i) => <Sk key={i} className="h-16" />)}</div>
      <Sk className="h-40" />
    </SkeletonPage>
  );
}
