import {
  addDaysToDateText,
  formatDateInJakarta,
  formatDateTimeInJakarta,
  getRunStartsAtEpochMs,
  toHoursAndMinutes,
} from './run-time.js';

describe('run time helpers', () => {
  it('reads the run date and meeting time as Jakarta time', () => {
    expect(getRunStartsAtEpochMs('2026-12-20', '06:00')).toBe(Date.UTC(2026, 11, 19, 23, 0, 0));
    expect(getRunStartsAtEpochMs('2026-12-20', '06:00:00')).toBe(Date.UTC(2026, 11, 19, 23, 0, 0));
  });

  it('cuts stored times down to hours and minutes', () => {
    expect(toHoursAndMinutes('06:30:00')).toBe('06:30');
  });

  it('tells today in Jakarta, which can be a day ahead of UTC', () => {
    expect(formatDateInJakarta(Date.UTC(2026, 11, 19, 20, 0, 0))).toBe('2026-12-20');
  });

  it('writes date and time in Jakarta', () => {
    expect(formatDateTimeInJakarta(Date.UTC(2026, 11, 19, 20, 5, 0))).toBe('2026-12-20 03:05');
  });

  it('adds days across a month end', () => {
    expect(addDaysToDateText('2026-12-27', 7)).toBe('2027-01-03');
  });
});
