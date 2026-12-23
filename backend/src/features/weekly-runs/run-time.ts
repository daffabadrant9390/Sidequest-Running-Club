// Run dates and meeting times are entered in Asia/Jakarta time, which has no daylight saving.
const JAKARTA_UTC_OFFSET = '+07:00';
const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

/** The moment the run starts: the run date plus the meeting time, in Jakarta time. */
export function getRunStartsAtEpochMs(runDate: string, kumpulTime: string): number {
  return Date.parse(`${runDate}T${kumpulTime.slice(0, 5)}:00${JAKARTA_UTC_OFFSET}`);
}

/** Cuts a stored time such as 06:00:00 down to 06:00. */
export function toHoursAndMinutes(kumpulTime: string): string {
  return kumpulTime.slice(0, 5);
}

const jakartaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: JAKARTA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in Jakarta, written as YYYY-MM-DD. */
export function formatDateInJakarta(epochMs: number): string {
  return jakartaDateFormatter.format(epochMs);
}

const jakartaDateTimeFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: JAKARTA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Written as YYYY-MM-DD HH:mm in Jakarta time. */
export function formatDateTimeInJakarta(epochMs: number): string {
  const timeParts = Object.fromEntries(
    jakartaDateTimeFormatter.formatToParts(epochMs).map((part) => [part.type, part.value]),
  );
  return `${timeParts['year']}-${timeParts['month']}-${timeParts['day']} ${timeParts['hour']}:${timeParts['minute']}`;
}

export function addDaysToDateText(dateText: string, daysToAdd: number): string {
  const shiftedDate = new Date(`${dateText}T00:00:00Z`);
  shiftedDate.setUTCDate(shiftedDate.getUTCDate() + daysToAdd);
  return shiftedDate.toISOString().slice(0, 10);
}
