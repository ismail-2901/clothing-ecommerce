import { Skeleton } from "@/components/ui/skeleton";

export default function ShopLoading() {
  return (
    <div className="container-shell min-w-0 space-y-6 py-6 sm:py-8">
      {/* Header skeleton */}
      <div className="space-y-3 border-b border-border pb-6">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-56 sm:h-12 sm:w-72" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      {/* Filters + controls + 4:5 grid */}
      <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="hidden flex-col gap-6 lg:flex">
          {Array.from({ length: 4 }).map((_, groupIdx) => (
            <div key={groupIdx} className="space-y-2.5">
              <Skeleton className="h-3 w-24" />
              {Array.from({ length: 4 }).map((_, rowIdx) => (
                <Skeleton key={rowIdx} className="h-11 w-full rounded-[var(--radius-md)]" />
              ))}
            </div>
          ))}
        </div>

        <div className="min-w-0 space-y-6">
          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-11 w-28 rounded-full lg:w-32" />
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-48 rounded-md" />
              <Skeleton className="h-11 w-44 rounded-full" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="space-y-3">
                <Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-lg)]" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
