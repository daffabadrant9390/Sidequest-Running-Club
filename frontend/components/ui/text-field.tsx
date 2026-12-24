import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps } from "react";

import { joinClassNames } from "@/lib/class-names";

interface TextFieldProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;
  errorMessage?: string | undefined;
  hint?: string | undefined;
  /** Text shown inside the field before what is typed, such as @ for an Instagram username. */
  leadingText?: string | undefined;
}

/**
 * A labelled input with its hint and error text wired up for screen readers.
 * Password inputs get a button that shows or hides the typed text.
 */
export function TextField({
  label,
  errorMessage,
  hint,
  leadingText,
  className,
  type,
  ...inputProps
}: TextFieldProps) {
  const fieldId = useId();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const isPasswordField = type === "password";
  const inputType = isPasswordField && isPasswordVisible ? "text" : type;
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
      <div className="relative">
        {leadingText ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-muted-foreground"
          >
            {leadingText}
          </span>
        ) : null}
        <input
          id={fieldId}
          type={inputType}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={joinClassNames(
            "min-h-11 w-full rounded-(--radius-input) border border-border bg-card px-3.5 text-[15px] text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60",
            isPasswordField && "pr-12",
            leadingText && "pl-8",
            errorMessage && "border-accent",
            className,
          )}
          {...inputProps}
        />
        {isPasswordField ? (
          <button
            type="button"
            onClick={() => setIsPasswordVisible((isVisible) => !isVisible)}
            aria-label={isPasswordVisible ? `Hide ${label}` : `Show ${label}`}
            aria-pressed={isPasswordVisible}
            className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-(--radius-input) text-muted-foreground transition-colors hover:text-foreground"
          >
            {isPasswordVisible ? (
              <EyeOff aria-hidden="true" className="size-5" />
            ) : (
              <Eye aria-hidden="true" className="size-5" />
            )}
          </button>
        ) : null}
      </div>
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
