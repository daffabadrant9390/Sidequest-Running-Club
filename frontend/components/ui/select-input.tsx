"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";

import { joinClassNames } from "@/lib/class-names";

import {
  FLOATING_PANEL_CLASS_NAMES,
  PANEL_TRIGGER_CLASS_NAMES,
} from "./floating-panel-class-names";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps {
  id?: string | undefined;
  value: string | undefined;
  onValueChange: (value: string) => void;
  options: ReadonlyArray<SelectOption>;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string | undefined;
  ariaLabel?: string | undefined;
  onBlur?: (() => void) | undefined;
}

/** A drop-down list drawn by the app instead of the browser, so it matches the design. */
export function SelectInput({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  disabled = false,
  invalid = false,
  describedBy,
  ariaLabel,
  onBlur,
}: SelectInputProps) {
  return (
    <SelectPrimitive.Root
      {...(value === undefined ? {} : { value })}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        onBlur={onBlur}
        className={joinClassNames(
          PANEL_TRIGGER_CLASS_NAMES,
          "data-[placeholder]:text-muted-foreground",
          invalid && "border-accent",
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild>
          <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className={joinClassNames(
            FLOATING_PANEL_CLASS_NAMES,
            "max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width)",
          )}
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="relative flex min-h-11 cursor-pointer items-center rounded-lg py-2 pr-10 pl-3 text-[15px] outline-none select-none data-[highlighted]:bg-soft-surface data-[state=checked]:font-semibold"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-3">
                  <Check aria-hidden="true" className="size-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
