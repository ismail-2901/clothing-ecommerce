import { Skeleton } from "@/components/ui/skeleton";

export default function StorefrontLoading() {
  return (
    <div role="status" aria-label="Loading storefront" className="bg-background">
      {/* Hero Skeleton */}
      <div className="grid grid-cols-1 border-b border-border lg:min-h-[min(78vh,780px)] lg:grid-cols-[1.08fr_1fr]">
        <Skeleton className="order-first aspect-[4/5] max-h-[430px] rounded-none lg:order-last lg:aspect-auto lg:max-h-none lg:min-h-full" />
        <div className="flex flex-col justify-between px-4 py-8 sm:px-6 sm:py-10 lg:border-r lg:border-border lg:py-14 lg:pr-12 lg:pl-[max(32px,calc((100vw-1320px)/2))]">
          <div className="space-y-4">
            <Skeleton className="h-5 w-44 rounded-full" />
            <Skeleton className="h-14 w-3/4 rounded-lg" />
            <Skeleton className="h-14 w-2/3 rounded-lg" />
            <Skeleton className="h-12 w-full max-w-md rounded-md" />
            <Skeleton className="h-[52px] w-44 rounded-full" />
          </div>
        </div>
      </div>

      {/* Category & Product Rail Skeletons */}
      <div className="container-shell space-y-12 py-12 sm:py-16">
        <div className="space-y-6">
          <Skeleton className="h-9 w-56 rounded-md" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] w-full rounded-[var(--radius-lg)]" />
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <Skeleton className="h-9 w-40 rounded-md" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/5] w-full rounded-[var(--radius-lg)]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
