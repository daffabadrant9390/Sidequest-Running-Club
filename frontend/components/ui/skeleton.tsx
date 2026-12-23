import type { ReactNode } from "react";

import { joinClassNames } from "@/lib/class-names";

/** One shimmering placeholder block. Give it the size and the rounding of what it stands in for. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={joinClassNames("skeleton rounded-(--radius-input)", className)}
    />
  );
}

interface LoadingRegionProps {
  /** Said by screen readers while the placeholders are showing, for example "Loading the runs…". */
  label: string;
  className?: string;
  children: ReactNode;
}

/** Wraps placeholders so assistive technology hears one status message instead of empty boxes. */
export function LoadingRegion({ label, className, children }: LoadingRegionProps) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
