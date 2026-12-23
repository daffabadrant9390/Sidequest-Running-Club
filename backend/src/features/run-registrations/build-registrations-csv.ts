import type { RegistrationRow } from '../../database/schema.js';
import { formatDateTimeInJakarta } from '../weekly-runs/run-time.js';

const CSV_COLUMN_TITLES = [
  'Name',
  'WhatsApp',
  'Instagram',
  'Distance',
  'Pace group',
  'First time',
  'Note',
  'Registered at (Jakarta)',
];

/**
 * Spreadsheet programs run text that starts with = + - or @ as a formula.
 * A leading apostrophe keeps it as plain text.
 */
function escapeCsvCell(cellText: string, isTrustedPhoneNumber = false): string {
  const needsGuard = !isTrustedPhoneNumber && /^[=+\-@\t\r]/.test(cellText);
  const safeText = needsGuard ? `'${cellText}` : cellText;
  return `"${safeText.replace(/"/g, '""')}"`;
}

/** Starts with a byte order mark so Excel reads names with accents correctly. */
export function buildRegistrationsCsv(registeredRunners: RegistrationRow[]): string {
  const dataRows = registeredRunners.map((registration) => [
    escapeCsvCell(registration.fullName),
    // Already checked to be +62 and digits only, so the leading plus is safe.
    escapeCsvCell(registration.whatsappNumber, true),
    escapeCsvCell(registration.instagramHandle ?? ''),
    escapeCsvCell(registration.distance ?? ''),
    escapeCsvCell(registration.paceGroup ?? ''),
    escapeCsvCell(registration.isFirstTime ? 'Yes' : 'No'),
    escapeCsvCell(registration.note ?? ''),
    escapeCsvCell(formatDateTimeInJakarta(registration.createdAt.getTime())),
  ]);

  const allRows = [CSV_COLUMN_TITLES.map((columnTitle) => escapeCsvCell(columnTitle)), ...dataRows];
  return `\uFEFF${allRows.map((row) => row.join(',')).join('\r\n')}\r\n`;
}
