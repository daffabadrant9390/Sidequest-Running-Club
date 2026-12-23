"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";

import { formatRunDate } from "@/lib/format-run-date";
import { joinClassNames } from "@/lib/class-names";

import { FieldShell } from "./field-shell";
import {
  FLOATING_PANEL_CLASS_NAMES,
  PANEL_TRIGGER_CLASS_NAMES,
} from "./floating-panel-class-names";

interface DateFieldProps {
  label: string;
  /** The date as YYYY-MM-DD, or an empty text when nothing is chosen. */
  value: string;
  onValueChange: (value: string) => void;
  /** Dates before this one (YYYY-MM-DD) cannot be chosen. */
  earliestDate?: string;
  placeholder?: string;
  disabled?: boolean;
  errorMessage?: string | undefined;
  hint?: string | undefined;
  onBlur?: (() => void) | undefined;
}

/** "2026-12-27" as a calendar date at local midnight, without any time zone shifting it. */
export function parseCalendarDate(dateText: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText);
  if (!match) {
    return undefined;
  }
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

/** A calendar date as YYYY-MM-DD, using the date the person sees on the calendar. */
export function formatCalendarDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** A labelled date field that opens a calendar, instead of the browser's own date picker. */
export function DateField({
  label,
  value,
  onValueChange,
  earliestDate,
  placeholder = "Choose a date",
  disabled = false,
  errorMessage,
  hint,
  onBlur,
}: DateFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedDate = parseCalendarDate(value);
  const earliestSelectableDate = earliestDate ? parseCalendarDate(earliestDate) : undefined;

  return (
    <FieldShell label={label} hint={hint} errorMessage={errorMessage}>
      {({ fieldId, describedBy }) => (
        <PopoverPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
          <PopoverPrimitive.Trigger asChild>
            <button
              id={fieldId}
              type="button"
              disabled={disabled}
              aria-describedby={describedBy}
              onBlur={onBlur}
              className={joinClassNames(PANEL_TRIGGER_CLASS_NAMES, errorMessage && "border-accent")}
            >
              <span
                className={joinClassNames("truncate", !selectedDate && "text-muted-foreground")}
              >
                {selectedDate ? formatRunDate(value) : placeholder}
              </span>
              <CalendarDays aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            </button>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content
              align="start"
              sideOffset={6}
              collisionPadding={12}
              aria-label={`${label} calendar`}
              className={joinClassNames(FLOATING_PANEL_CLASS_NAMES, "p-2")}
            >
              <DayPicker
                mode="single"
                weekStartsOn={1}
                {...(selectedDate ? { selected: selectedDate, defaultMonth: selectedDate } : {})}
                {...(earliestSelectableDate
                  ? { disabled: { before: earliestSelectableDate } }
                  : {})}
                onSelect={(chosenDate) => {
                  if (chosenDate) {
                    onValueChange(formatCalendarDate(chosenDate));
                    setIsOpen(false);
                  }
                }}
                className="calendar-theme"
              />
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      )}
    </FieldShell>
  );
}
