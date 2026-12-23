import type { Metadata } from "next";

import { SITE_LOCALE, SITE_NAME } from "./site-identity";

/** The card in the public folder (the logo on black). Pages without a picture of their own share it. */
const DEFAULT_SHARE_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME}. No pace. No pressure. Just run.`,
};

interface PageMetadataOptions {
  /** The name of the page. The site name is added after it. */
  title: string;
  description: string;
  /** The path of the page, such as "/gallery". It becomes the canonical address. */
  path: string;
  /** A picture for share previews. The generated card of the site is used when it is left out. */
  imageUrl?: string | undefined;
  imageAlt?: string | undefined;
  /** Keeps the page out of search results, for pages that are not ready. */
  isHiddenFromSearch?: boolean;
}

/** The metadata every public page needs: title, description, canonical address and share cards. */
export function buildPageMetadata({
  title,
  description,
  path,
  imageUrl,
  imageAlt,
  isHiddenFromSearch = false,
}: PageMetadataOptions): Metadata {
  const shareImages = imageUrl
    ? [{ url: imageUrl, alt: imageAlt ?? title }]
    : [DEFAULT_SHARE_IMAGE];
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: isHiddenFromSearch ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: SITE_LOCALE,
      title: `${title} | ${SITE_NAME}`,
      description,
      url: path,
      images: shareImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: shareImages.map((image) => image.url),
    },
  };
}
