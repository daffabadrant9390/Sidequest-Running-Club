"use client";

import { Clock } from "lucide-react";
import { useMemo } from "react";

import { ComboboxInput, type ComboboxOption } from "./combobox-input";
import { FieldShell } from "./field-shell";

const MINUTES_BETWEEN_OPTIONS = 5;

interface TimeFieldProps {
  label: string;
  /** The time as HH:MM (24 hours), or an empty text when nothing is chosen. */
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  errorMessage?: string | undefined;
  hint?: string | undefined;
  onBlur?: (() => void) | undefined;
}

function buildTimeOption(timeText: string): ComboboxOption {
  return { value: timeText, label: timeText, keywords: [timeText.replace(":", "")] };
}

/** Every time of the day in steps of five minutes, plus the current value when it is not on a step. */
function buildTimeOptions(currentValue: string): ComboboxOption[] {
  const timeOptions: ComboboxOption[] = [];
  for (let minuteOfDay = 0; minuteOfDay < 24 * 60; minuteOfDay += MINUTES_BETWEEN_OPTIONS) {
    const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, "0");
    const minutes = String(minuteOfDay % 60).padStart(2, "0");
    timeOptions.push(buildTimeOption(`${hours}:${minutes}`));
  }
  const isCurrentValueMissing =
    /^\d{2}:\d{2}$/.test(currentValue) &&
    !timeOptions.some((option) => option.value === currentValue);
  return isCurrentValueMissing ? [buildTimeOption(currentValue), ...timeOptions] : timeOptions;
}

/** A labelled time field with a searchable list: scroll to a time, or type "0630" to jump to it. */
export function TimeField({
  label,
  value,
  onValueChange,
  placeholder = "Choose a time",
  disabled = false,
  errorMessage,
  hint,
  onBlur,
}: TimeFieldProps) {
  const timeOptions = useMemo(() => buildTimeOptions(value), [value]);

  return (
    <FieldShell label={label} hint={hint} errorMessage={errorMessage}>
      {({ fieldId, describedBy }) => (
        <ComboboxInput
          id={fieldId}
          value={value === "" ? undefined : value}
          onValueChange={onValueChange}
          options={timeOptions}
          placeholder={placeholder}
          searchPlaceholder="Type a time, such as 0630"
          emptyMessage="There is no such time."
          disabled={disabled}
          invalid={Boolean(errorMessage)}
          describedBy={describedBy}
          onBlur={onBlur}
          renderValue={(selectedOption) => (
            <span className="flex items-center gap-2 truncate">
              <Clock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className={selectedOption ? undefined : "text-muted-foreground"}>
                {selectedOption?.label ?? placeholder}
              </span>
            </span>
          )}
        />
      )}
    </FieldShell>
  );
}
