import { requestJson } from "@/lib/api/request-json";

import { getSiteSettings, updateSiteSettings } from "./site-settings-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const settings = {
  contactEmail: null,
  whatsappNumber: null,
  whatsappChannelUrl: null,
  instagramHandle: "sidequestrunners",
  threadsHandle: null,
  stravaClubUrl: null,
  footerLine: null,
};

beforeEach(() => jest.resetAllMocks());

describe("site settings API", () => {
  it("reads the settings", async () => {
    requestJsonMock.mockResolvedValue({ settings });

    await expect(getSiteSettings()).resolves.toEqual(settings);
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/api/settings" }),
    );
  });

  it("sends the changes with PATCH", async () => {
    requestJsonMock.mockResolvedValue({ settings });

    await expect(updateSiteSettings(settings)).resolves.toEqual(settings);
    expect(requestJsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ method: "PATCH", body: settings }),
    );
  });
});
