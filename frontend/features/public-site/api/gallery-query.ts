export const PUBLIC_GALLERY_PAGE_SIZE = 24;

interface GalleryQuery {
  tag: string;
  page: number;
}

type SearchParameterValue = string | string[] | undefined;

function firstValue(value: SearchParameterValue): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** Reads the tag and the page from the address of the gallery. A bad page number becomes page 1. */
export function parseGalleryQuery(
  searchParams: Record<string, SearchParameterValue>,
): GalleryQuery {
  const page = Number.parseInt(firstValue(searchParams.page), 10);
  return {
    tag: firstValue(searchParams.tag).slice(0, 30),
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** The address of a page of the gallery. The first page and the tag "all" have no extra parts. */
export function buildGalleryPath({ tag, page }: GalleryQuery): string {
  const query = new URLSearchParams();
  if (tag !== "") {
    query.set("tag", tag);
  }
  if (page > 1) {
    query.set("page", String(page));
  }
  const queryText = query.toString();
  return queryText === "" ? "/gallery" : `/gallery?${queryText}`;
}
