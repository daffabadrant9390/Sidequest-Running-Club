"use client";

import { useId } from "react";

import { joinClassNames } from "@/lib/class-names";

interface ChoiceChipsProps {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  /** The chosen option, or an empty string when nothing is chosen yet. */
  value: string;
  onValueChange: (value: string) => void;
  errorMessage?: string | undefined;
}

/** A few short options shown as pills, where exactly one can be chosen. */
export function ChoiceChips({
  label,
  options,
  value,
  onValueChange,
  errorMessage,
}: ChoiceChipsProps) {
  const labelId = useId();
  const errorId = `${labelId}-error`;

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm font-semibold">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={errorMessage ? errorId : undefined}
        className="flex flex-wrap gap-2"
      >
        {options.map((option) => {
          const isChosen = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => onValueChange(option.value)}
              className={joinClassNames(
                "min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isChosen
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-transparent text-foreground hover:bg-soft-surface",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-accent">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
