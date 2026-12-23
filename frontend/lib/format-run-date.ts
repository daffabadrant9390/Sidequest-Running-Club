const JAKARTA_TIME_ZONE = "Asia/Jakarta";

/** Today's date in Jakarta as YYYY-MM-DD, whatever time zone the browser is in. */
export function getTodayInJakarta(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: JAKARTA_TIME_ZONE }).format(now);
}

/** A run date such as 2026-12-27 as "Sun, 27 Dec 2026". */
export function formatRunDate(runDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: JAKARTA_TIME_ZONE,
  }).format(new Date(`${runDate}T00:00:00+07:00`));
}

/** The same date in Indonesian and in full, for WhatsApp messages: "Minggu, 27 Desember 2026". */
export function formatRunDateInIndonesian(runDate: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: JAKARTA_TIME_ZONE,
  }).format(new Date(`${runDate}T00:00:00+07:00`));
}
