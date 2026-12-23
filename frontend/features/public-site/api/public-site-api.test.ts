import { fetchPublicJson } from "@/lib/api/fetch-public-json";

import {
  getPublicGallery,
  getPublicHeroSlides,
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
