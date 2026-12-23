import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * Accepts a number with its country code, such as +62 812-3456-789 or +1 415 555 0123, and
 * returns it in the international format without spaces (+628123456789). Returns null when it is
 * not a valid number. A number without a country code is refused, because the country is unknown.
 */
export function normalizePhoneNumber(rawNumber: string): string | null {
  const trimmedNumber = rawNumber.trim();
  if (!trimmedNumber.startsWith('+')) {
    return null;
  }
  const parsedNumber = parsePhoneNumberFromString(trimmedNumber);
  return parsedNumber?.isValid() ? parsedNumber.number : null;
}
