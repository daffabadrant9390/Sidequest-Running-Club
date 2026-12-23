"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Command } from "cmdk";
import { Check, ChevronDown, Search } from "lucide-react";
import { useState, type ReactNode } from "react";

import { joinClassNames } from "@/lib/class-names";

import {
  FLOATING_PANEL_CLASS_NAMES,
  PANEL_TRIGGER_CLASS_NAMES,
} from "./floating-panel-class-names";

export interface ComboboxOption {
  value: string;
  label: string;
  /** Short text shown at the right of the option, such as a country calling code. */
  description?: string;
  /** Extra words the search also matches. */
  keywords?: ReadonlyArray<string>;
}

interface ComboboxInputProps {
  id?: string | undefined;
  value: string | undefined;
  onValueChange: (value: string) => void;
  options: ReadonlyArray<ComboboxOption>;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string | undefined;
  ariaLabel?: string | undefined;
  onBlur?: (() => void) | undefined;
  /** Replaces the text inside the button, for example to show only a flag. */
  renderValue?: (selectedOption: ComboboxOption | undefined) => ReactNode;
  triggerClassName?: string;
  panelClassName?: string;
}

/** A drop-down with a search box: the person can scroll the list or type to narrow it down. */
export function ComboboxInput({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyMessage = "Nothing matches your search.",
  disabled = false,
  invalid = false,
  describedBy,
  ariaLabel,
  onBlur,
  renderValue,
  triggerClassName,
  panelClassName,
}: ComboboxInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((option) => option.value === value);

  function chooseOption(optionValue: string) {
    onValueChange(optionValue);
    setIsOpen(false);
  }

  return (
    <PopoverPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          // The popover trigger adds aria-controls itself while the list is open.
          // eslint-disable-next-line jsx-a11y/role-has-required-aria-props
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          onBlur={onBlur}
          className={joinClassNames(
            PANEL_TRIGGER_CLASS_NAMES,
            invalid && "border-accent",
            triggerClassName,
          )}
        >
          {renderValue ? (
            renderValue(selectedOption)
          ) : (
            <span
              className={joinClassNames("truncate", !selectedOption && "text-muted-foreground")}
            >
              {selectedOption?.label ?? placeholder}
            </span>
          )}
          <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className={joinClassNames(
            FLOATING_PANEL_CLASS_NAMES,
            "w-(--radix-popover-trigger-width) min-w-64",
            panelClassName,
          )}
        >
          <Command label={searchPlaceholder}>
            <div className="flex items-center gap-2 border-b border-border px-3 focus-within:shadow-[inset_0_0_0_2px_var(--accent)]">
              <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <Command.Input
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="combobox-search-input min-h-11 w-full bg-transparent text-[15px] placeholder:text-muted-foreground"
              />
            </div>
            <Command.List className="max-h-64 overflow-y-auto p-1">
              <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">
                {emptyMessage}
              </Command.Empty>
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.value}
                  keywords={[
                    option.label,
                    ...(option.description ? [option.description] : []),
                    ...(option.keywords ?? []),
                  ]}
                  onSelect={() => chooseOption(option.value)}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[15px] select-none data-[selected=true]:bg-soft-surface"
                >
                  <span className="flex-1 truncate">{option.label}</span>
                  {option.description ? (
                    <span className="text-sm text-muted-foreground">{option.description}</span>
                  ) : null}
                  {option.value === value ? (
                    <Check aria-label="Selected" className="size-4 shrink-0" />
                  ) : null}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
