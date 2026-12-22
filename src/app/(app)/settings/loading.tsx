import { Sk, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <Sk className="h-8 w-1/2" />
      <Sk className="h-24" />
      <Sk className="h-24" />
      <Sk className="h-24" />
    </SkeletonPage>
  );
}
