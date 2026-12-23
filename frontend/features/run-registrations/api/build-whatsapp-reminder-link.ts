import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { formatRunDateInIndonesian } from "@/lib/format-run-date";

import type { Registration } from "./registration-schemas";

/**
 * A wa.me link that opens WhatsApp with a ready-made reminder for one runner. The message is sent
 * from the WhatsApp of whoever is signed in on this computer, after they press send.
 */
export function buildWhatsappReminderLink(input: { registration: Registration; run: Run }): string {
  const { registration, run } = input;
  const firstName = registration.fullName.trim().split(/\s+/)[0] ?? registration.fullName;
  const mapLine = run.meetingPointUrl ? `\nPeta: ${run.meetingPointUrl}` : "";
  const message =
    `Halo ${firstName}! 👋\n\n` +
    `Pengingat dari Sidequest: ${run.title} dimulai ${formatRunDateInIndonesian(run.runDate)}, ` +
    `kumpul jam ${run.kumpulTime} WIB di ${run.meetingPointName}.${mapLine}\n\n` +
    `Sampai ketemu! 🏃`;
  const digitsOnly = registration.whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
}
