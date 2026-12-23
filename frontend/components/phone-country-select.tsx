"use client";

import { Globe } from "lucide-react";
import { useMemo, type ComponentType } from "react";
import { getCountryCallingCode, type Country } from "react-phone-number-input";

import { ComboboxInput, type ComboboxOption } from "@/components/ui/combobox-input";

interface PhoneCountrySelectProps {
  value?: Country | undefined;
  options: ReadonlyArray<{ value?: Country | undefined; label: string; divider?: boolean }>;
  onChange: (country: Country | undefined) => void;
  onBlur?: () => void;
  disabled?: boolean;
  readOnly?: boolean;
  "aria-label"?: string;
  iconComponent: ComponentType<{ country: Country; label: string; "aria-hidden"?: boolean }>;
}

/**
 * The country picker of the phone number field: a searchable list instead of the browser's own
 * drop-down. People can type the country name or its calling code, such as "indo" or "62".
 */
export function PhoneCountrySelect({
  value,
  options,
  onChange,
  onBlur,
  disabled = false,
  readOnly = false,
  "aria-label": ariaLabel,
  iconComponent: FlagIcon,
}: PhoneCountrySelectProps) {
  const countryOptions = useMemo(
    () =>
      options.flatMap<ComboboxOption>((option) =>
        option.value && !option.divider
          ? [
              {
                value: option.value,
                label: option.label,
                description: `+${getCountryCallingCode(option.value)}`,
              },
            ]
          : [],
      ),
    [options],
  );

  return (
    <ComboboxInput
      value={value}
      onValueChange={(country) => onChange(country as Country)}
      options={countryOptions}
      disabled={disabled || readOnly}
      ariaLabel={ariaLabel}
      onBlur={onBlur}
      searchPlaceholder="Search country or code"
      emptyMessage="No country matches your search."
      triggerClassName="w-auto min-w-20 px-2.5"
      panelClassName="w-72"
      renderValue={(selectedOption) =>
        value && selectedOption ? (
          <span className="flex h-5 w-7 items-center">
            <FlagIcon country={value} label={selectedOption.label} aria-hidden />
          </span>
        ) : (
          <Globe aria-hidden="true" className="size-5 text-muted-foreground" />
        )
      }
    />
  );
}
