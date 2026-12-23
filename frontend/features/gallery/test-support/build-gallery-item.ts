import type { GalleryItem, GalleryList } from "../api/gallery-schemas";

/** A gallery item as the backend returns it, for tests. */
export function buildGalleryItem(overrides: Partial<GalleryItem> = {}): GalleryItem {
  return {
    id: "4d3c2b1a-0f9e-4d8c-8b7a-6f5e4d3c2b1a",
    media: {
      id: "5e4d3c2b-1a0f-4e9d-8c8b-7a6f5e4d3c2b",
      mediaKind: "image",
      publicUrl: "https://media.example.test/gallery/a.webp",
    },
    caption: "Sunrise at GBK",
    altText: null,
    tag: "Long Run",
    sortOrder: 0,
    published: true,
    ...overrides,
  };
}

export function buildGalleryList(
  items: GalleryItem[] = [buildGalleryItem()],
  overrides: Partial<GalleryList> = {},
): GalleryList {
  return {
    items,
    page: 1,
    pageSize: 24,
    totalCount: items.length,
    tags: [{ tag: "Long Run", itemCount: items.length }],
    photoCount: items.length,
    videoCount: 0,
    shownCount: items.filter((item) => item.published).length,
    hiddenCount: items.filter((item) => !item.published).length,
    ...overrides,
  };
}
