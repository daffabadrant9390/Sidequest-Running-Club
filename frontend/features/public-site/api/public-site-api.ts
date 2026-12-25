import { cacheLife, cacheTag } from "next/cache";

import {
  publicGalleryListResponseSchema,
  type PublicGalleryList,
} from "@/features/gallery/api/gallery-schemas";
import {
  publicLegalPageResponseSchema,
  type LegalPageKind,
  type LegalPageWithSections,
} from "@/features/legal-pages/api/legal-page-schemas";
import type { HeroSlide } from "@/features/hero-slides/api/hero-slide-schemas";
import { nextPublishedRunResponseSchema } from "@/features/public-weekly-run/api/public-weekly-run-schemas";
import {
  siteSettingsResponseSchema,
  type SiteSettings,
} from "@/features/site-settings/api/site-settings-schemas";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { fetchPublicJson } from "@/lib/api/fetch-public-json";

import { publicHeroSlidesResponseSchema } from "./public-site-schemas";

/** Every public page reads content with this tag, so one call can refresh them all. */
export const PUBLIC_CONTENT_CACHE_TAG = "public-content";

/**
 * Pages are built on the server from content that is kept for two minutes. A dashboard change
 * refreshes it at once through `app/revalidate-public-content`; if that call fails, the change
 * still shows up within a few minutes, and visitors never wait for the backend.
 */
const PUBLIC_CONTENT_LIFETIME = { stale: 60, revalidate: 120, expire: 86_400 } as const;

/** The loaders below throw when the backend fails, so a failure is never kept. */
async function orNull<Content>(load: () => Promise<Content>): Promise<Content | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

async function readSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife(PUBLIC_CONTENT_LIFETIME);
  cacheTag(PUBLIC_CONTENT_CACHE_TAG);
  const { settings } = await fetchPublicJson({
    path: "/api/public/settings",
    responseSchema: siteSettingsResponseSchema,
  });
  return settings;
}

async function readHeroSlides(): Promise<HeroSlide[]> {
  "use cache";
  cacheLife(PUBLIC_CONTENT_LIFETIME);
  cacheTag(PUBLIC_CONTENT_CACHE_TAG);
  const { slides } = await fetchPublicJson({
    path: "/api/public/hero-slides",
    responseSchema: publicHeroSlidesResponseSchema,
  });
  return slides;
}

async function readGallery(
  tag: string,
  page: number,
  pageSize: number,
): Promise<PublicGalleryList> {
  "use cache";
  cacheLife(PUBLIC_CONTENT_LIFETIME);
  cacheTag(PUBLIC_CONTENT_CACHE_TAG);
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (tag !== "") {
    query.set("tag", tag);
  }
  return fetchPublicJson({
    path: `/api/public/gallery?${query.toString()}`,
    responseSchema: publicGalleryListResponseSchema,
  });
}

async function readNextRun(): Promise<Run | null> {
  "use cache";
  cacheLife(PUBLIC_CONTENT_LIFETIME);
  cacheTag(PUBLIC_CONTENT_CACHE_TAG);
  const { run } = await fetchPublicJson({
    path: "/api/public/weekly-run",
    responseSchema: nextPublishedRunResponseSchema,
  });
  return run;
}

async function readLegalPage(kind: LegalPageKind): Promise<LegalPageWithSections | null> {
  "use cache";
  cacheLife(PUBLIC_CONTENT_LIFETIME);
  cacheTag(PUBLIC_CONTENT_CACHE_TAG);
  const { legalPage } = await fetchPublicJson({
    path: `/api/public/legal-pages/${kind}`,
    responseSchema: publicLegalPageResponseSchema,
  });
  return legalPage;
}

/**
 * A legal page for visitors. It is null while the team has not published it or it has no sections
 * yet, and also when the backend cannot be reached; both show the "ready soon" notice.
 */
export function getPublicLegalPage(kind: LegalPageKind): Promise<LegalPageWithSections | null> {
  return orNull(() => readLegalPage(kind));
}

/** The settings of the website, or null when the backend cannot be reached. */
export function getPublicSettings(): Promise<SiteSettings | null> {
  return orNull(readSettings);
}

/** The slides of the home page, or null when the backend cannot be reached. */
export function getPublicHeroSlides(): Promise<HeroSlide[] | null> {
  return orNull(readHeroSlides);
}

/** One page of the gallery (all tags when the tag is empty), or null when it cannot be loaded. */
export function getPublicGallery(options: {
  tag: string;
  page: number;
  pageSize: number;
}): Promise<PublicGalleryList | null> {
  return orNull(() => readGallery(options.tag, options.page, options.pageSize));
}

/** The next published run. The inner value is null when none is announced; null means a failure. */
export async function getPublicNextRun(): Promise<{ run: Run | null } | null> {
  const loaded = await orNull(async () => ({ run: await readNextRun() }));
  return loaded;
}
