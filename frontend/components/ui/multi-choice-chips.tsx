"use client";

import { useId } from "react";

import { joinClassNames } from "@/lib/class-names";

interface MultiChoiceChipsProps {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  /** The chosen options. Can be empty. */
  value: string[];
  onValueChange: (value: string[]) => void;
  hint?: string | undefined;
  errorMessage?: string | undefined;
  /** Shown instead of the chips when there are no options at all. */
  emptyMessage?: string;
}

/** Short options shown as pills, where any number can be chosen. */
export function MultiChoiceChips({
  label,
  options,
  value,
  onValueChange,
  hint,
  errorMessage,
  emptyMessage,
}: MultiChoiceChipsProps) {
  const labelId = useId();
  const hintId = `${labelId}-hint`;
  const errorId = `${labelId}-error`;
  const describedBy = [hint ? hintId : null, errorMessage ? errorId : null]
    .filter(Boolean)
    .join(" ");

  const toggle = (optionValue: string) => {
    onValueChange(
      value.includes(optionValue)
        ? value.filter((chosen) => chosen !== optionValue)
        : [...value, optionValue],
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm font-semibold">
        {label}
      </span>
      {options.length === 0 && emptyMessage ? (
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      ) : (
        <div
          role="group"
          aria-labelledby={labelId}
          aria-describedby={describedBy || undefined}
          className="flex flex-wrap gap-2"
        >
          {options.map((option) => {
            const isChosen = value.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isChosen}
                onClick={() => toggle(option.value)}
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
      )}
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-accent">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
