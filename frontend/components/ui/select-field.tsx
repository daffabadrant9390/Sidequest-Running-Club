"use client";

import { FieldShell } from "./field-shell";
import { SelectInput, type SelectOption } from "./select-input";

interface SelectFieldProps {
  label: string;
  options: ReadonlyArray<SelectOption>;
  value: string | undefined;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  errorMessage?: string | undefined;
  hint?: string | undefined;
  onBlur?: (() => void) | undefined;
}

/** A labelled drop-down with its hint and error text wired up for screen readers. */
export function SelectField({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  disabled,
  errorMessage,
  hint,
  onBlur,
}: SelectFieldProps) {
  return (
    <FieldShell label={label} hint={hint} errorMessage={errorMessage}>
      {({ fieldId, describedBy }) => (
        <SelectInput
          id={fieldId}
          value={value}
          onValueChange={onValueChange}
          options={options}
          {...(placeholder === undefined ? {} : { placeholder })}
          {...(disabled === undefined ? {} : { disabled })}
          invalid={Boolean(errorMessage)}
          describedBy={describedBy}
          onBlur={onBlur}
        />
      )}
    </FieldShell>
  );
}
