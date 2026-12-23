import { JsonLd } from "@/components/seo/json-ld";
import {
  getPublicGallery,
  getPublicHeroSlides,
  getPublicNextRun,
  getPublicSettings,
} from "@/features/public-site/api/public-site-api";
import { HeroCarousel } from "@/features/public-site/components/hero-carousel";
import { HomeFallbackHero } from "@/features/public-site/components/home-fallback-hero";
import { HomeGalleryPreview } from "@/features/public-site/components/home-gallery-preview";
import { HomeIntro } from "@/features/public-site/components/home-intro";
import { HomeJoinSection } from "@/features/public-site/components/home-join-section";
import { HomeNextRun } from "@/features/public-site/components/home-next-run";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";
import { SITE_DESCRIPTION } from "@/lib/seo/site-identity";
import {
  buildOrganizationStructuredData,
  buildWebSiteStructuredData,
} from "@/lib/seo/structured-data";
import { buildSiteLinks } from "@/lib/site-links";

export const metadata = buildPageMetadata({
  title: "Running club in Jakarta",
  description: SITE_DESCRIPTION,
  path: "/",
});

export default async function HomePage() {
  const [slides, nextRun, gallery, settings] = await Promise.all([
    getPublicHeroSlides(),
    getPublicNextRun(),
    getPublicGallery({ tag: "", page: 1, pageSize: 6 }),
    getPublicSettings(),
  ]);
  const links = buildSiteLinks(settings);

  return (
    <>
      <JsonLd data={buildOrganizationStructuredData(links)} />
      <JsonLd data={buildWebSiteStructuredData()} />
      <h1 className="sr-only">Sidequest Running Club, a running club in Jakarta</h1>
      {slides && slides.length > 0 ? <HeroCarousel slides={slides} /> : <HomeFallbackHero />}
      <HomeIntro />
      <HomeNextRun run={nextRun?.run ?? null} />
      <HomeGalleryPreview items={gallery?.items ?? []} />
      <HomeJoinSection links={links} />
    </>
  );
}
