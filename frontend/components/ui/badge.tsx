import type { ReactNode } from "react";

import { joinClassNames } from "@/lib/class-names";

const TONE_STYLES = {
  neutral: "bg-soft-surface text-foreground",
  accent: "bg-accent text-accent-foreground",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
} as const;

interface BadgeProps {
  tone?: keyof typeof TONE_STYLES;
  children: ReactNode;
}

/** A small label such as a role or a status. */
export function Badge({ tone = "neutral", children }: BadgeProps) {
  return (
    <span
      className={joinClassNames(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        TONE_STYLES[tone],
      )}
    >
      {children}
    </span>
  );
}
