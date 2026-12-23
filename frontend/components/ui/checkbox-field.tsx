"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { useId } from "react";

interface CheckboxFieldProps {
  label: string;
  hint?: string | undefined;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  onBlur?: (() => void) | undefined;
}

/** A checkbox drawn by the app, with a label and an optional explanation underneath. */
export function CheckboxField({
  label,
  hint,
  checked,
  onCheckedChange,
  disabled = false,
  onBlur,
}: CheckboxFieldProps) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;

  return (
    <div className="flex items-start gap-3">
      <CheckboxPrimitive.Root
        id={fieldId}
        checked={checked}
        onCheckedChange={(nextChecked) => onCheckedChange(nextChecked === true)}
        disabled={disabled}
        onBlur={onBlur}
        aria-describedby={hint ? hintId : undefined}
        className="mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-accent-foreground transition-colors data-[state=checked]:border-accent data-[state=checked]:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        <CheckboxPrimitive.Indicator>
          <Check aria-hidden="true" strokeWidth={3} className="size-3.5" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <div className="flex flex-col gap-0.5">
        <label htmlFor={fieldId} className="cursor-pointer text-sm font-semibold">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="text-sm text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
