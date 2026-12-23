import type { Metadata } from "next";
import { Suspense } from "react";

import { buildGalleryPath, parseGalleryQuery } from "@/features/public-site/api/gallery-query";
import { GalleryContent } from "@/features/public-site/components/gallery-content";
import { PageHeading } from "@/features/public-site/components/page-heading";
import { ImageGridSkeleton } from "@/components/ui/skeleton-patterns";
import { buildPageMetadata } from "@/lib/seo/build-page-metadata";

interface GalleryPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: GalleryPageProps): Promise<Metadata> {
  const { tag, page } = parseGalleryQuery(await searchParams);
  return buildPageMetadata({
    title: tag === "" ? "Gallery" : `${tag} photos`,
    description:
      tag === ""
        ? "Photos and videos from Sidequest runs in Jakarta: long runs, events, shoots and the community."
        : `Photos and videos tagged ${tag} from Sidequest runs in Jakarta.`,
    path: buildGalleryPath({ tag, page }),
  });
}

async function GalleryFromAddress({ searchParams }: GalleryPageProps) {
  const { tag, page } = parseGalleryQuery(await searchParams);
  return <GalleryContent tag={tag} page={page} />;
}

export default function GalleryPage({ searchParams }: GalleryPageProps) {
  return (
    <>
      <PageHeading
        label="Gallery"
        title="Gallery"
        summary="Moments from our runs. Long runs, events, shoots and the people who make them."
      />
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8 px-4 sm:px-5 pb-14 sm:pb-24 md:px-10">
        <Suspense fallback={<ImageGridSkeleton label="Loading the gallery…" />}>
          <GalleryFromAddress searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
