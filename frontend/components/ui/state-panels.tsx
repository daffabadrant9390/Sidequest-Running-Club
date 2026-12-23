import { TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "./button";

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

/** Shown when a request failed. The admin can try again without leaving the page. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-(--radius-card) border border-accent/40 bg-card px-6 py-10 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
        <TriangleAlert aria-hidden="true" className="size-6" />
      </span>
      <p className="max-w-md text-accent">{message}</p>
      <Button variant="secondary" size="small" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  /** What the admin sees, for example "No messages yet." */
  message: string;
  /** An optional second line that says what to do next. */
  hint?: string;
  /** An optional button or link, such as "Add slide". */
  action?: ReactNode;
}

/** Shown when a list has nothing to show, because it is empty or because a filter matched nothing. */
export function EmptyState({ icon: Icon, message, hint, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-(--radius-card) border border-dashed border-border bg-card px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-soft-surface text-muted-foreground">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <p className="max-w-md font-medium">{message}</p>
      {hint ? <p className="max-w-md text-sm text-muted-foreground">{hint}</p> : null}
      {action}
    </div>
  );
}
