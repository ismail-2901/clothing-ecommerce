import { Skeleton } from "@/components/ui/skeleton";

export default function ProductDetailLoading() {
  return (
    <div className="container-shell space-y-14 py-6 pb-24 sm:py-8 lg:pb-16">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12 xl:grid-cols-[1.25fr_1fr]">
        {/* Gallery skeleton */}
        <div className="flex flex-col gap-3 lg:flex-row lg:gap-4">
          <div className="hidden w-20 shrink-0 flex-col gap-2.5 lg:flex">
            {[0, 1, 2, 3].map((idx) => (
              <Skeleton
                key={idx}
                className="aspect-[4/5] w-full rounded-[var(--radius-md)]"
              />
            ))}
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-xl)]" />
            <div className="flex justify-center gap-2 lg:hidden">
              {[0, 1, 2, 3].map((idx) => (
                <Skeleton key={idx} className="h-2 w-2 rounded-full" />
              ))}
            </div>
          </div>
        </div>

        {/* Buy box skeleton */}
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-10 w-4/5 rounded-[var(--radius-md)]" />
            <Skeleton className="h-5 w-36" />
            <div className="flex items-center gap-3 pt-1">
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="space-y-2 pt-1">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-5/6" />
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-5">
            <Skeleton className="h-3.5 w-24" />
            <div className="flex gap-2">
              {[0, 1, 2].map((idx) => (
                <Skeleton key={idx} className="h-11 w-11 rounded-full" />
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex flex-wrap gap-2">
              {[0, 1, 2, 3, 4].map((idx) => (
                <Skeleton key={idx} className="h-11 w-14 rounded-full" />
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-5">
            <div className="flex gap-3">
              <Skeleton className="h-[52px] w-36 rounded-full" />
              <Skeleton className="h-[52px] flex-1 rounded-full" />
            </div>
            <Skeleton className="h-[52px] w-full rounded-full" />
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-border pt-5 sm:grid-cols-2">
            <Skeleton className="h-24 rounded-[var(--radius-md)]" />
            <Skeleton className="h-24 rounded-[var(--radius-md)]" />
          </div>
        </div>
      </div>

      {/* Tabs skeleton */}
      <div className="space-y-4 border-t border-border pt-10">
        <div className="flex gap-4">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-24" />
        </div>
        <Skeleton className="h-44 w-full rounded-[var(--radius-lg)]" />
      </div>
    </div>
  );
}
