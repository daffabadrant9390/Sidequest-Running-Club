import { joinClassNames } from "@/lib/class-names";

import { LoadingRegion, Skeleton } from "./skeleton";

const CARD_CLASS_NAME = "rounded-(--radius-card) border border-border bg-card p-4";

function countOf(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index);
}

interface PatternProps {
  label: string;
  count?: number;
}

/** A row with a picture on the left: weekly runs and hero slides. */
export function MediaRowListSkeleton({
  label,
  count = 4,
  hasHandle = false,
}: PatternProps & { hasHandle?: boolean }) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-3">
      {countOf(count).map((index) => (
        <div
          key={index}
          className={joinClassNames(
            CARD_CLASS_NAME,
            "flex flex-col gap-4 md:flex-row md:items-center",
          )}
        >
          {hasHandle ? <Skeleton className="size-11 shrink-0 rounded-full" /> : null}
          <Skeleton className="aspect-video w-full md:w-40 md:shrink-0" />
          <div className="flex flex-1 flex-col gap-2.5">
            <Skeleton className="h-5 w-2/3 max-w-xs" />
            <Skeleton className="h-4 w-1/2 max-w-sm" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20 rounded-full" />
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** A row of text lines with buttons on the right: people and registrations. */
export function PersonRowListSkeleton({ label, count = 5 }: PatternProps) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-3">
      {countOf(count).map((index) => (
        <div
          key={index}
          className={joinClassNames(
            CARD_CLASS_NAME,
            "flex flex-col gap-3 md:flex-row md:items-center md:justify-between",
          )}
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** A message card: name and status, contact line, the text, then the buttons. */
export function MessageListSkeleton({ label, count = 4 }: PatternProps) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-3">
      {countOf(count).map((index) => (
        <div key={index} className={joinClassNames(CARD_CLASS_NAME, "flex flex-col gap-3")}>
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-64 max-w-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** A grid of picture cards with a few lines under each: the gallery. */
export function ImageGridSkeleton({
  label,
  count = 8,
  hasCaption = true,
}: PatternProps & { hasCaption?: boolean }) {
  return (
    <LoadingRegion label={label} className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {countOf(count).map((index) => (
        <div
          key={index}
          className="flex flex-col overflow-hidden rounded-(--radius-card) border border-border bg-card"
        >
          <Skeleton className="aspect-square w-full rounded-none" />
          {hasCaption ? (
            <div className="flex flex-col gap-2 p-3">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : null}
        </div>
      ))}
    </LoadingRegion>
  );
}

/** A stack of labelled inputs and a save button: settings and the run form. */
export function FormSkeleton({ label, fieldCount = 5 }: { label: string; fieldCount?: number }) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-5">
      {countOf(fieldCount).map((index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <Skeleton className="h-11 w-32 rounded-full" />
    </LoadingRegion>
  );
}

/** Three sections of the overview: this week with its banner, the latest sign-ups, shortcuts. */
export function OverviewSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-6">
      <div className={joinClassNames(CARD_CLASS_NAME, "flex flex-col gap-3")}>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="aspect-video w-full max-w-md" />
        <Skeleton className="h-7 w-2/3 max-w-sm" />
        <Skeleton className="h-4 w-1/2 max-w-xs" />
        <Skeleton className="h-2 w-full max-w-md rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {countOf(3).map((index) => (
          <div key={index} className={joinClassNames(CARD_CLASS_NAME, "flex flex-col gap-2")}>
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-8 w-12" />
          </div>
        ))}
      </div>
      <div className={joinClassNames(CARD_CLASS_NAME, "flex flex-col gap-3")}>
        <Skeleton className="h-5 w-32" />
        {countOf(4).map((index) => (
          <div key={index} className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

/** The run page: title with badges, action buttons, the tabs, then the form. */
export function RunDetailSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label} className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-4 w-80 max-w-full" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>
      <div className="flex flex-col gap-5">
        {countOf(4).map((index) => (
          <div key={index} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

/** The dashboard while the sign-in check runs: a sidebar of menu items beside the content. */
export function AdminShellSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label} className="flex min-h-dvh">
      <div className="hidden w-64 shrink-0 flex-col gap-3 border-r border-border p-4 md:flex">
        <Skeleton className="mb-4 h-8 w-32" />
        {countOf(7).map((index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-6 p-6">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-40 w-full max-w-3xl" />
        <Skeleton className="h-40 w-full max-w-3xl" />
      </div>
    </LoadingRegion>
  );
}
