import { requestJson } from "@/lib/api/request-json";

import { getOverview } from "./overview-api";

jest.mock("@/lib/api/request-json");

describe("overview API", () => {
  it("reads the overview", async () => {
    const overview = {
      nextRun: null,
      hasPublishedUpcomingRun: false,
      newMessageCount: 0,
      firstTimerCount: 0,
      latestSignUps: [],
      activeHeroSlideCount: 0,
    };
    jest.mocked(requestJson).mockResolvedValue({ overview });

    await expect(getOverview()).resolves.toEqual(overview);
    expect(requestJson).toHaveBeenCalledWith(expect.objectContaining({ path: "/api/overview" }));
  });
});
