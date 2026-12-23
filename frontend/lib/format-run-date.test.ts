import { formatRunDate, formatRunDateInIndonesian, getTodayInJakarta } from "./format-run-date";

describe("format run date", () => {
  it("formats a run date", () => {
    expect(formatRunDate("2026-12-27")).toMatch(/Sun.*27 Dec 2026/);
  });

  it("formats a run date in Indonesian", () => {
    expect(formatRunDateInIndonesian("2026-12-27")).toBe("Minggu, 27 Desember 2026");
  });

  it("uses the date in Jakarta, even when it is already the next day there", () => {
    // 20:00 UTC on 26 December is 03:00 on 27 December in Jakarta.
    expect(getTodayInJakarta(new Date("2026-12-26T20:00:00Z"))).toBe("2026-12-27");
    expect(getTodayInJakarta(new Date("2026-12-26T10:00:00Z"))).toBe("2026-12-26");
  });
});
