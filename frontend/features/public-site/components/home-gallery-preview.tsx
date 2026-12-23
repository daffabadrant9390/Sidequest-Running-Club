import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { GalleryItem } from "@/features/gallery/api/gallery-schemas";

import { GalleryTile } from "./gallery-tile";

/** A row of recent photos with a link to the whole gallery. Left out when there are none. */
export function HomeGalleryPreview({ items }: { items: GalleryItem[] }) {
  const photos = items.filter((item) => item.media?.mediaKind === "image").slice(0, 6);
  if (photos.length === 0) {
    return null;
  }
  return (
    <section
      aria-labelledby="home-gallery-heading"
      className="mx-auto w-full max-w-[1240px] px-5 pb-16 md:px-10 md:pb-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold tracking-[0.14em] text-accent uppercase">
            / Gallery
          </p>
          <h2
            id="home-gallery-heading"
            className="mt-3 font-heading text-3xl break-words uppercase md:text-5xl"
          >
            From our runs
          </h2>
        </div>
        <Button renderAsChild variant="secondary">
          <Link href="/gallery">See the full gallery</Link>
        </Button>
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {photos.map((item) => (
          <li key={item.id}>
            <GalleryTile item={item} showsCaption={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}
