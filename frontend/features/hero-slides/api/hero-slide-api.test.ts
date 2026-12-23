import { requestJson, requestNoContent } from "@/lib/api/request-json";

import { buildHeroSlide } from "../test-support/build-hero-slide";
import {
  createHeroSlide,
  deleteHeroSlide,
  listHeroSlides,
  reorderHeroSlides,
  updateHeroSlide,
} from "./hero-slide-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const slide = buildHeroSlide();

beforeEach(() => jest.resetAllMocks());

describe("hero slide API", () => {
  it("lists slides", async () => {
    const list = { slides: [slide], totalCount: 1, shownCount: 1, hiddenCount: 0 };
    requestJsonMock.mockResolvedValue(list);
    await expect(listHeroSlides()).resolves.toEqual(list);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/hero-slides" }),
    );
  });

  it("asks the server to filter by website visibility", async () => {
    requestJsonMock.mockResolvedValue({ slides: [], totalCount: 0, shownCount: 0, hiddenCount: 0 });
    await listHeroSlides("hidden");
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/hero-slides?visibility=hidden" }),
    );
  });

  it("creates, changes and reorders slides", async () => {
    requestJsonMock.mockResolvedValue({ slide });
    const body = {
      headline: "x",
      subtitle: null,
      buttonLabel: null,
      buttonUrl: null,
      desktopMediaId: "m",
      mobileMediaId: null,
      altText: "a",
      focusX: 50,
      focusY: 50,
      active: true,
    };
    await expect(createHeroSlide(body)).resolves.toEqual(slide);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: "POST", path: "/api/hero-slides" }),
    );

    await expect(updateHeroSlide(slide.id, { active: false })).resolves.toEqual(slide);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: "PATCH", body: { active: false } }),
    );

    requestJsonMock.mockResolvedValue({ slides: [slide] });
    await expect(reorderHeroSlides([slide.id])).resolves.toEqual([slide]);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: "PUT", path: "/api/hero-slides/order" }),
    );
  });

  it("deletes a slide", async () => {
    await deleteHeroSlide(slide.id);
    expect(requestNoContent).toHaveBeenCalledWith({
      path: `/api/hero-slides/${slide.id}`,
      method: "DELETE",
    });
  });
});
