import type { MetadataRoute } from "next";

import { buildGalleryPath } from "@/features/public-site/api/gallery-query";
import { getPublicGallery, getPublicLegalPage } from "@/features/public-site/api/public-site-api";
import { buildAbsoluteUrl } from "@/lib/site-url";

/** Every public page that is ready, plus a page of the gallery for each tag. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const gallery = await getPublicGallery({ tag: "", page: 1, pageSize: 1 });
  const [privacyPolicy, termsAndConditions] = await Promise.all([
    getPublicLegalPage("privacy-policy"),
    getPublicLegalPage("terms-and-conditions"),
  ]);
  // A page that is still "ready soon" is not listed, so search engines only see finished pages.
  const legalPages = [
    ...(privacyPolicy ? [{ path: "/privacy-policy" }] : []),
    ...(termsAndConditions ? [{ path: "/terms-and-conditions" }] : []),
  ].map(({ path }) => ({
    url: buildAbsoluteUrl(path),
    changeFrequency: "yearly" as const,
    priority: 0.3,
  }));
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
    ...legalPages,
  ];
}
