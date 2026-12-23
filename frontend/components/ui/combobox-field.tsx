"use client";

import { ComboboxInput, type ComboboxOption } from "./combobox-input";
import { FieldShell } from "./field-shell";

interface ComboboxFieldProps {
  label: string;
  options: ReadonlyArray<ComboboxOption>;
  value: string | undefined;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  errorMessage?: string | undefined;
  hint?: string | undefined;
  onBlur?: (() => void) | undefined;
}

/** A labelled drop-down with a search box, with its hint and error text wired up for screen readers. */
export function ComboboxField({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  disabled,
  errorMessage,
  hint,
  onBlur,
}: ComboboxFieldProps) {
  return (
    <FieldShell label={label} hint={hint} errorMessage={errorMessage}>
      {({ fieldId, describedBy }) => (
        <ComboboxInput
          id={fieldId}
          value={value}
          onValueChange={onValueChange}
          options={options}
          {...(placeholder === undefined ? {} : { placeholder })}
          {...(searchPlaceholder === undefined ? {} : { searchPlaceholder })}
          {...(emptyMessage === undefined ? {} : { emptyMessage })}
          {...(disabled === undefined ? {} : { disabled })}
          invalid={Boolean(errorMessage)}
          describedBy={describedBy}
          onBlur={onBlur}
        />
      )}
    </FieldShell>
  );
}
