import { requestJson, requestNoContent } from "@/lib/api/request-json";

import {
  galleryItemResponseSchema,
  galleryListResponseSchema,
  type GalleryItem,
  type GalleryList,
  type GalleryVisibility,
} from "./gallery-schemas";

export const GALLERY_PAGE_SIZE = 24;

/** The backend allows at most 100 items per page. */
const ARRANGE_PAGE_SIZE = 100;

export interface GalleryFilter {
  /** An empty string shows every tag. */
  tag: string;
  /** Whether the website shows the items. "all" lists every item. */
  visibility: GalleryVisibility;
  page: number;
}

export interface GalleryItemChanges {
  caption: string | null;
  altText: string | null;
  tag: string;
  published: boolean;
}

export async function listGalleryItems(filter: GalleryFilter): Promise<GalleryList> {
  const queryParameters = new URLSearchParams({
    page: String(filter.page),
    pageSize: String(GALLERY_PAGE_SIZE),
  });
  if (filter.tag !== "") {
    queryParameters.set("tag", filter.tag);
  }
  if (filter.visibility !== "all") {
    queryParameters.set("visibility", filter.visibility);
  }
  return requestJson({
    path: `/api/gallery-items?${queryParameters.toString()}`,
    responseSchema: galleryListResponseSchema,
  });
}

export async function createGalleryItem(newItem: {
  mediaId: string;
  tag: string;
  caption?: string | null;
}): Promise<GalleryItem> {
  const { item } = await requestJson({
    path: "/api/gallery-items",
    method: "POST",
    body: newItem,
    responseSchema: galleryItemResponseSchema,
  });
  return item;
}

export async function updateGalleryItem(
  itemId: string,
  changes: Partial<GalleryItemChanges>,
): Promise<GalleryItem> {
  const { item } = await requestJson({
    path: `/api/gallery-items/${itemId}`,
    method: "PATCH",
    body: changes,
    responseSchema: galleryItemResponseSchema,
  });
  return item;
}

export async function deleteGalleryItem(itemId: string): Promise<void> {
  await requestNoContent({ path: `/api/gallery-items/${itemId}`, method: "DELETE" });
}

/** Every item in the gallery in its current order, for the arrange screen. */
export async function listEveryGalleryItem(): Promise<GalleryItem[]> {
  const everyItem: GalleryItem[] = [];
  let page = 1;
  let totalCount = 0;
  do {
    const pageResponse = await requestJson({
      path: `/api/gallery-items?page=${page}&pageSize=${ARRANGE_PAGE_SIZE}`,
      responseSchema: galleryListResponseSchema,
    });
    everyItem.push(...pageResponse.items);
    totalCount = pageResponse.totalCount;
    page += 1;
  } while (everyItem.length < totalCount && page <= Math.ceil(totalCount / ARRANGE_PAGE_SIZE));
  return everyItem;
}

/** Saves the new order. The list must hold every gallery item exactly once. */
export async function saveGalleryOrder(itemIds: string[]): Promise<void> {
  await requestNoContent({ path: "/api/gallery-items/order", method: "PUT", body: { itemIds } });
}
