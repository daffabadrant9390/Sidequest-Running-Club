import { normalizePhoneNumber } from '../user-management/normalize-phone-number.js';

/**
 * Accepts a number from any country with its country code, such as +62 812-3456-789 or
 * +1 415 555 0123. A number without a plus sign is read as Indonesian: 08123456789 or
 * 628123456789 (spaces, dashes and brackets are fine). Returns the international format
 * without spaces, such as +628123456789, or null when it is not a valid number.
 */
export function normalizeWhatsappNumber(rawNumber: string): string | null {
  const normalizedNumber = normalizeAnyNumber(rawNumber);
  // WhatsApp runs on mobile numbers. Indonesian ones start with 8 after the country code.
  if (normalizedNumber?.startsWith('+62') && !/^\+628\d{8,11}$/.test(normalizedNumber)) {
    return null;
  }
  return normalizedNumber;
}

function normalizeAnyNumber(rawNumber: string): string | null {
  const trimmedNumber = rawNumber.trim();
  if (trimmedNumber.startsWith('+')) {
    return normalizePhoneNumber(trimmedNumber);
  }

  const digitsOnly = trimmedNumber.replace(/[\s\-().]/g, '');
  if (!/^\d+$/.test(digitsOnly)) {
    return null;
  }
  if (digitsOnly.startsWith('0')) {
    return normalizePhoneNumber(`+62${digitsOnly.slice(1)}`);
  }
  if (digitsOnly.startsWith('62')) {
    return normalizePhoneNumber(`+${digitsOnly}`);
  }
  return null;
}
