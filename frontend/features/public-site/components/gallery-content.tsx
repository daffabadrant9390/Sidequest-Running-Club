import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { Reveal } from "@/components/ui/reveal";
import { joinClassNames } from "@/lib/class-names";
import {
  buildBreadcrumbStructuredData,
  buildImageGalleryStructuredData,
} from "@/lib/seo/structured-data";

import { buildGalleryPath, PUBLIC_GALLERY_PAGE_SIZE } from "../api/gallery-query";
import { getPublicGallery } from "../api/public-site-api";
import { GalleryTile } from "./gallery-tile";

const chipStyles =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[15px] font-semibold transition-colors";

interface GalleryContentProps {
  tag: string;
  page: number;
}

function GalleryMessage({ heading, children }: { heading: string; children: string }) {
  return (
    <div className="rounded-(--radius-card) border border-border bg-card px-4 py-10 text-center sm:px-6 sm:py-14">
      <h2 className="font-heading text-2xl uppercase">{heading}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted-foreground">{children}</p>
    </div>
  );
}

/** The photos and videos of the gallery, read on the server so search engines see every photo. */
export async function GalleryContent({ tag, page }: GalleryContentProps) {
  const gallery = await getPublicGallery({ tag, page, pageSize: PUBLIC_GALLERY_PAGE_SIZE });

  if (gallery === null) {
    return (
      <GalleryMessage heading="The gallery is not available">
        We could not load the photos right now. Please try again in a few minutes.
      </GalleryMessage>
    );
  }
  if (gallery.items.length === 0 && page > 1) {
    notFound();
  }

  const totalPages = Math.max(Math.ceil(gallery.totalCount / PUBLIC_GALLERY_PAGE_SIZE), 1);
  const currentPath = buildGalleryPath({ tag, page });

  return (
    <>
      <JsonLd data={buildImageGalleryStructuredData(gallery.items, currentPath)} />
      <JsonLd
        data={buildBreadcrumbStructuredData([
          { name: "Home", path: "/" },
          { name: "Gallery", path: "/gallery" },
        ])}
      />
      {gallery.tags.length > 0 ? (
        <nav aria-label="Filter the gallery by tag" className="flex flex-wrap gap-2">
          <Link
            href="/gallery"
            aria-current={tag === "" ? "page" : undefined}
            className={joinClassNames(
              chipStyles,
              tag === ""
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card hover:bg-soft-surface",
            )}
          >
            All
          </Link>
          {gallery.tags.map((tagOption) => (
            <Link
              key={tagOption.tag}
              href={buildGalleryPath({ tag: tagOption.tag, page: 1 })}
              aria-current={tagOption.tag === tag ? "page" : undefined}
              className={joinClassNames(
                chipStyles,
                tagOption.tag === tag
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card hover:bg-soft-surface",
              )}
            >
              {tagOption.tag}
            </Link>
          ))}
        </nav>
      ) : null}

      {gallery.items.length === 0 ? (
        <GalleryMessage heading={tag === "" ? "No photos yet" : "Nothing here yet"}>
          {tag === ""
            ? "Photos and videos from our runs will show up here."
            : `There are no photos or videos tagged ${tag} yet.`}
        </GalleryMessage>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {gallery.items.map((item, index) => (
            <li key={item.id}>
              {page === 1 && index < 4 ? (
                <GalleryTile item={item} isPriority />
              ) : (
                <Reveal variant="fade" delayMs={(index % 4) * 80}>
                  <GalleryTile item={item} isPriority={false} />
                </Reveal>
              )}
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <Reveal variant="fade">
          <nav aria-label="Gallery pages" className="flex items-center justify-between gap-3">
            {page > 1 ? (
              <Link
                href={buildGalleryPath({ tag, page: page - 1 })}
                rel="prev"
                className={`${chipStyles} border-border bg-card hover:bg-soft-surface`}
              >
                Previous
              </Link>
            ) : (
              <span />
            )}
            <p className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </p>
            {page < totalPages ? (
              <Link
                href={buildGalleryPath({ tag, page: page + 1 })}
                rel="next"
                className={`${chipStyles} border-border bg-card hover:bg-soft-surface`}
              >
                Next
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </Reveal>
      ) : null}
    </>
  );
}
