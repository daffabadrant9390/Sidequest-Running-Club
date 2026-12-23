import { render, screen } from "@testing-library/react";

import {
  buildGalleryItem,
  buildGalleryList,
} from "@/features/gallery/test-support/build-gallery-item";

import { getPublicGallery } from "../api/public-site-api";
import { GalleryContent } from "./gallery-content";

jest.mock("../api/public-site-api", () => ({ getPublicGallery: jest.fn() }));
const notFoundMock = jest.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
jest.mock("next/navigation", () => ({ notFound: () => notFoundMock() }));

const galleryMock = jest.mocked(getPublicGallery);

async function renderContent(tag: string, page: number) {
  render(await GalleryContent({ tag, page }));
}

beforeEach(() => jest.clearAllMocks());

describe("GalleryContent", () => {
  it("shows the photos, a link per tag and data for search engines", async () => {
    galleryMock.mockResolvedValue(
      buildGalleryList([buildGalleryItem({ altText: "Runners at GBK" })], {
        tags: [
          { tag: "Long Run", itemCount: 1 },
          { tag: "Shoot", itemCount: 2 },
        ],
      }),
    );

    await renderContent("", 1);

    expect(galleryMock).toHaveBeenCalledWith({ tag: "", page: 1, pageSize: 24 });
    expect(screen.getByAltText("Runners at GBK")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Shoot" })).toHaveAttribute(
      "href",
      "/gallery?tag=Shoot",
    );
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(2);
  });

  it("marks the chosen tag", async () => {
    galleryMock.mockResolvedValue(buildGalleryList());

    await renderContent("Long Run", 1);

    expect(screen.getByRole("link", { name: "Long Run" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "All" })).not.toHaveAttribute("aria-current");
  });

  it("links to the previous and next pages", async () => {
    galleryMock.mockResolvedValue(
      buildGalleryList([buildGalleryItem()], { totalCount: 60, page: 2 }),
    );

    await renderContent("Shoot", 2);

    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute(
      "href",
      "/gallery?tag=Shoot",
    );
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/gallery?tag=Shoot&page=3",
    );
  });

  it("has no previous link on the first page and no next link on the last", async () => {
    galleryMock.mockResolvedValue(buildGalleryList([buildGalleryItem()], { totalCount: 30 }));
    await renderContent("", 1);
    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toBeInTheDocument();
  });

  it("has no next link on the last page", async () => {
    galleryMock.mockResolvedValue(buildGalleryList([buildGalleryItem()], { totalCount: 30 }));
    await renderContent("", 2);
    expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/gallery");
  });

  it("explains an empty gallery and an empty tag", async () => {
    galleryMock.mockResolvedValue(buildGalleryList([], { tags: [] }));
    await renderContent("", 1);
    expect(screen.getByText("No photos yet")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Filter the gallery by tag" }),
    ).not.toBeInTheDocument();
  });

  it("says when a tag has nothing in it", async () => {
    galleryMock.mockResolvedValue(buildGalleryList([]));
    await renderContent("Event", 1);
    expect(screen.getByText("Nothing here yet")).toBeInTheDocument();
    expect(screen.getByText("There are no photos or videos tagged Event yet.")).toBeInTheDocument();
  });

  it("says so when the gallery cannot be loaded", async () => {
    galleryMock.mockResolvedValue(null);

    await renderContent("", 1);

    expect(screen.getByText("The gallery is not available")).toBeInTheDocument();
  });

  it("answers with not found for a page far past the end", async () => {
    galleryMock.mockResolvedValue(buildGalleryList([]));

    await expect(GalleryContent({ tag: "", page: 9 })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
