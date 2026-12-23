import type { GalleryItem } from "@/features/gallery/api/gallery-schemas";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import type { SiteLinks } from "@/lib/site-links";
import { buildAbsoluteUrl } from "@/lib/site-url";

import {
  SITE_CITY,
  SITE_COUNTRY_CODE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_TAGLINE,
} from "./site-identity";

const SCHEMA_CONTEXT = "https://schema.org";

const JAKARTA_ADDRESS = {
  "@type": "PostalAddress",
  addressLocality: SITE_CITY,
  addressCountry: SITE_COUNTRY_CODE,
} as const;

/** What the alt text of a gallery photo says when the admins did not write one. */
export function describeGalleryItem(item: GalleryItem): string {
  return item.altText || item.caption || `${item.tag} photo from a Sidequest run in Jakarta`;
}

/** The club itself, for the home page. Helps search engines show it as an organization. */
export function buildOrganizationStructuredData(links: SiteLinks) {
  const profileLinks = [links.instagramUrl, links.threadsUrl, links.stravaClubUrl].filter(
    (link): link is string => link !== null,
  );
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "SportsClub",
    name: SITE_NAME,
    alternateName: SITE_SHORT_NAME,
    slogan: SITE_TAGLINE,
    description: SITE_DESCRIPTION,
    url: buildAbsoluteUrl("/"),
    logo: buildAbsoluteUrl("/logo-512.png"),
    sport: "Running",
    address: JAKARTA_ADDRESS,
    areaServed: SITE_CITY,
    sameAs: profileLinks,
    ...(links.contactEmail ? { email: links.contactEmail } : {}),
  };
}

export function buildWebSiteStructuredData() {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: SITE_SHORT_NAME,
    url: buildAbsoluteUrl("/"),
    inLanguage: "en",
  };
}

/** The next run as an event, so search engines can show its date and place. */
export function buildRunEventStructuredData(run: Run) {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "SportsEvent",
    name: run.title,
    sport: "Running",
    startDate: run.startsAt,
    eventStatus: `${SCHEMA_CONTEXT}/EventScheduled`,
    eventAttendanceMode: `${SCHEMA_CONTEXT}/OfflineEventAttendanceMode`,
    location: { "@type": "Place", name: run.meetingPointName, address: JAKARTA_ADDRESS },
    organizer: { "@type": "SportsClub", name: SITE_NAME, url: buildAbsoluteUrl("/") },
    url: buildAbsoluteUrl("/weekly-run"),
    ...(run.description ? { description: run.description } : {}),
    ...(run.banner ? { image: [run.banner.publicUrl] } : {}),
    ...(run.capacity !== null ? { maximumAttendeeCapacity: run.capacity } : {}),
  };
}

/** A page of photos, each with its description. */
export function buildImageGalleryStructuredData(items: GalleryItem[], path: string) {
  const photos = items.filter((item) => item.media?.mediaKind === "image" && item.media.publicUrl);
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "ImageGallery",
    name: `${SITE_SHORT_NAME} gallery`,
    url: buildAbsoluteUrl(path),
    image: photos.map((item) => ({
      "@type": "ImageObject",
      contentUrl: item.media?.publicUrl,
      name: item.caption || item.tag,
      description: describeGalleryItem(item),
    })),
  };
}

export function buildBreadcrumbStructuredData(crumbs: { name: string; path: string }[]) {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: buildAbsoluteUrl(crumb.path),
    })),
  };
}
