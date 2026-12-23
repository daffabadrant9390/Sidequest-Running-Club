import type { MetadataRoute } from "next";

import { buildGalleryPath } from "@/features/public-site/api/gallery-query";
import { getPublicGallery } from "@/features/public-site/api/public-site-api";
import { buildAbsoluteUrl } from "@/lib/site-url";

/** Every public page that is ready, plus a page of the gallery for each tag. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const gallery = await getPublicGallery({ tag: "", page: 1, pageSize: 1 });
  const galleryTagPages = (gallery?.tags ?? []).map((tagOption) => ({
    url: buildAbsoluteUrl(buildGalleryPath({ tag: tagOption.tag, page: 1 })),
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  return [
    { url: buildAbsoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: buildAbsoluteUrl("/weekly-run"), changeFrequency: "daily", priority: 0.9 },
    { url: buildAbsoluteUrl("/gallery"), changeFrequency: "weekly", priority: 0.7 },
    ...galleryTagPages,
    { url: buildAbsoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.4 },
  ];
}
