/**
 * Accepts 08123456789, +628123456789 or 628123456789 (spaces, dashes and brackets are fine) and
 * returns the international format +628123456789. Returns null when it is not an Indonesian
 * mobile number.
 */
export function normalizeWhatsappNumber(rawNumber: string): string | null {
  const digitsAndPlus = rawNumber.replace(/[\s\-().]/g, '');
  if (!/^\+?\d+$/.test(digitsAndPlus)) {
    return null;
  }

  const digitsOnly = digitsAndPlus.replace(/^\+/, '');
  let internationalDigits: string;
  if (digitsOnly.startsWith('0')) {
    internationalDigits = `62${digitsOnly.slice(1)}`;
  } else if (digitsOnly.startsWith('62')) {
    internationalDigits = digitsOnly;
  } else {
    return null;
  }

  // Indonesian mobile numbers start with 8 after the country code and have 9 to 12 more digits.
  return /^628\d{8,11}$/.test(internationalDigits) ? `+${internationalDigits}` : null;
}
