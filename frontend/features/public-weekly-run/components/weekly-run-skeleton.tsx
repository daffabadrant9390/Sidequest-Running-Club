import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

const CARD_CLASS_NAME = "rounded-(--radius-card) border border-border bg-card p-4 sm:p-5";

/**
 * Stands in for the run while it loads: the banner, the details, the map and the form, in the
 * places they will appear. It has the same two columns as the real page, so nothing jumps.
 */
export function WeeklyRunSkeleton() {
  return (
    <LoadingRegion
      label="Loading this week's run…"
      className="mx-auto grid w-full max-w-[1240px] items-start gap-6 px-4 sm:px-5 pb-14 sm:pb-24 md:px-10 lg:grid-cols-2 lg:gap-12"
    >
      <div className="flex flex-col gap-5">
        <Skeleton className="aspect-video w-full rounded-(--radius-card)" />
        <div className={`${CARD_CLASS_NAME} flex flex-col gap-3`}>
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="mt-2 flex gap-2">
            <Skeleton className="h-8 w-16 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
        </div>
        <Skeleton className="aspect-[16/7] w-full rounded-(--radius-card)" />
      </div>
      <div className={`${CARD_CLASS_NAME} flex flex-col gap-4`}>
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-3 w-full rounded-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-2/3 rounded-full" />
      </div>
    </LoadingRegion>
  );
}
