import { buildRun } from "@/features/weekly-runs/test-support/build-run";

import { describeWeeklyRunPage } from "./weekly-run-seo";

describe("describeWeeklyRunPage", () => {
  it("says what the next run is, when and where", () => {
    const { title, description } = describeWeeklyRunPage(
      buildRun({
        title: "Sunday Long Run",
        runDate: "2026-12-27",
        kumpulTime: "05:30",
        meetingPointName: "GBK Gate 7",
      }),
    );

    expect(title).toBe("Sunday Long Run, Sun, 27 Dec 2026");
    expect(description).toContain("Sun, 27 Dec 2026 at 05:30");
    expect(description).toContain("GBK Gate 7");
  });

  it("stays general when no run is announced", () => {
    expect(describeWeeklyRunPage(null).title).toBe("Weekly run");
  });
});
