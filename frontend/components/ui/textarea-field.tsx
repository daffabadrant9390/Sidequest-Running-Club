import { useId, type ComponentProps } from "react";

import { joinClassNames } from "@/lib/class-names";

interface TextareaFieldProps extends Omit<ComponentProps<"textarea">, "id"> {
  label: string;
  errorMessage?: string | undefined;
  hint?: string | undefined;
}

/** A labelled multi-line input with its hint and error text wired up for screen readers. */
export function TextareaField({
  label,
  errorMessage,
  hint,
  className,
  ...textareaProps
}: TextareaFieldProps) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint ? hintId : null, errorMessage ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={fieldId}
        aria-invalid={errorMessage ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={joinClassNames(
          "min-h-28 w-full rounded-(--radius-input) border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60",
          errorMessage && "border-accent",
          className,
        )}
        {...textareaProps}
      />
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
