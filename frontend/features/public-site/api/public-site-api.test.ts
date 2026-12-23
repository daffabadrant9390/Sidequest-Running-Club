import { fetchPublicJson } from "@/lib/api/fetch-public-json";

import {
  getPublicGallery,
  getPublicHeroSlides,
  getPublicLegalPage,
  getPublicNextRun,
  getPublicSettings,
} from "./public-site-api";

jest.mock("next/cache", () => ({ cacheLife: jest.fn(), cacheTag: jest.fn() }));
jest.mock("@/lib/api/fetch-public-json", () => ({ fetchPublicJson: jest.fn() }));

const fetchMock = jest.mocked(fetchPublicJson);

beforeEach(() => fetchMock.mockReset());

describe("public site api", () => {
  it("reads the settings", async () => {
    fetchMock.mockResolvedValue({ settings: { instagramHandle: "a" } });

    await expect(getPublicSettings()).resolves.toEqual({ instagramHandle: "a" });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/api/public/settings" }),
    );
  });

  it("reads the hero slides", async () => {
    fetchMock.mockResolvedValue({ slides: [{ id: "one" }] });

    await expect(getPublicHeroSlides()).resolves.toEqual([{ id: "one" }]);
  });

  it("asks for one page of the gallery, with the tag only when there is one", async () => {
    fetchMock.mockResolvedValue({ items: [] });

    await getPublicGallery({ tag: "", page: 1, pageSize: 24 });
    await getPublicGallery({ tag: "Long Run", page: 2, pageSize: 24 });

    expect(fetchMock.mock.calls[0]?.[0].path).toBe("/api/public/gallery?page=1&pageSize=24");
    expect(fetchMock.mock.calls[1]?.[0].path).toBe(
      "/api/public/gallery?page=2&pageSize=24&tag=Long+Run",
    );
  });

  it("reads a legal page, and gives null when it is not published or cannot be loaded", async () => {
    fetchMock.mockResolvedValueOnce({ legalPage: null });
    await expect(getPublicLegalPage("privacy-policy")).resolves.toBeNull();
    expect(fetchMock.mock.calls[0]?.[0].path).toBe("/api/public/legal-pages/privacy-policy");

    const legalPage = {
      page: {
        kind: "terms-and-conditions",
        title: "Terms",
        description: null,
        published: true,
        updatedAt: null,
      },
      sections: [],
    };
    fetchMock.mockResolvedValueOnce({ legalPage });
    await expect(getPublicLegalPage("terms-and-conditions")).resolves.toEqual(legalPage);

    fetchMock.mockRejectedValueOnce(new Error("down"));
    await expect(getPublicLegalPage("privacy-policy")).resolves.toBeNull();
  });

  it("tells a run from no run", async () => {
    fetchMock.mockResolvedValueOnce({ run: { id: "run-1" } });
    await expect(getPublicNextRun()).resolves.toEqual({ run: { id: "run-1" } });

    fetchMock.mockResolvedValueOnce({ run: null });
    await expect(getPublicNextRun()).resolves.toEqual({ run: null });
  });

  it("returns null when the backend fails, instead of throwing", async () => {
    fetchMock.mockRejectedValue(new Error("down"));

    await expect(getPublicSettings()).resolves.toBeNull();
    await expect(getPublicHeroSlides()).resolves.toBeNull();
    await expect(getPublicGallery({ tag: "", page: 1, pageSize: 24 })).resolves.toBeNull();
    await expect(getPublicNextRun()).resolves.toBeNull();
  });
});
