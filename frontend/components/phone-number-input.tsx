"use client";

import { useId } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { PhoneCountrySelect } from "@/components/phone-country-select";

interface PhoneNumberInputProps {
  label: string;
  /** The number in the international format without spaces, such as +628123456789. */
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  defaultCountry?: "ID" | "SG" | "MY" | "US" | "AU" | "GB";
  errorMessage?: string | undefined;
  hint?: string | undefined;
  /** An example of the number without its country code. */
  placeholder?: string;
  disabled?: boolean;
}

/**
 * A phone number field with a country picker. The picker sets the country code (flag and +62 style
 * prefix) and the person types the rest. It reports the full number in the international format,
 * which is also what the backend stores.
 */
export function PhoneNumberInput({
  label,
  value,
  onChange,
  defaultCountry = "ID",
  errorMessage,
  hint,
  placeholder,
  disabled = false,
}: PhoneNumberInputProps) {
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
      <PhoneInput
        id={fieldId}
        className="phone-number-input"
        data-invalid={errorMessage ? "true" : undefined}
        international
        addInternationalOption={false}
        countrySelectComponent={PhoneCountrySelect}
        withCountryCallingCode
        countryCallingCodeEditable={false}
        defaultCountry={defaultCountry}
        value={value}
        onChange={(newValue) => onChange(newValue ?? undefined)}
        disabled={disabled}
        {...(placeholder === undefined ? {} : { placeholder })}
        aria-invalid={errorMessage ? true : undefined}
        aria-describedby={describedBy || undefined}
        countrySelectProps={{ "aria-label": `${label}: country` }}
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
