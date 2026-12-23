import { useId, type ReactNode } from "react";

interface FieldShellProps {
  label: string;
  hint?: string | undefined;
  errorMessage?: string | undefined;
  /** Receives the id the control must use and the ids of the hint and error text it is described by. */
  children: (controlProps: { fieldId: string; describedBy: string | undefined }) => ReactNode;
}

/** The label, hint and error text around a form control, wired up for screen readers. */
export function FieldShell({ label, hint, errorMessage, children }: FieldShellProps) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy =
    [hint ? hintId : null, errorMessage ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="w-fit cursor-pointer text-sm font-semibold">
        {label}
      </label>
      {children({ fieldId, describedBy })}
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
