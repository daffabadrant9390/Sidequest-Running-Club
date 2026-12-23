import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { listGalleryItems, type GalleryFilter } from "../api/gallery-api";

export const GALLERY_QUERY_KEY = ["gallery"] as const;

/** The gallery grid. Keeps showing the old page while a new tag or page loads. */
export function useGalleryList(filter: GalleryFilter) {
  return useQuery({
    queryKey: [...GALLERY_QUERY_KEY, filter],
    queryFn: () => listGalleryItems(filter),
    placeholderData: keepPreviousData,
  });
}
