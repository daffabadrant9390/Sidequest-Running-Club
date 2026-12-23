import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import type { GalleryItem } from "@/features/gallery/api/gallery-schemas";
import { buildResponsiveImageSource } from "@/lib/media/responsive-image";
import { describeGalleryItem } from "@/lib/seo/structured-data";

/** The tile is square. The browser picks the real size from the smaller copies with `sizes`. */
const TILE_WIDTH_IN_PIXELS = 480;
const TILE_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

interface GalleryTileProps {
  item: GalleryItem;
  /** Photos at the top of the page are loaded first. */
  isPriority?: boolean;
  /** Shows the caption under the photo. Previews on the home page leave it out. */
  showsCaption?: boolean;
}

/** One photo or video of the gallery, as a square tile with its description for search engines. */
export function GalleryTile({ item, isPriority = false, showsCaption = true }: GalleryTileProps) {
  if (!item.media?.publicUrl) {
    return null;
  }
  const description = describeGalleryItem(item);
  const tileStyles = "aspect-square w-full rounded-(--radius-card) bg-soft-surface object-cover";

  return (
    <figure className="flex flex-col gap-2">
      {item.media.mediaKind === "video" ? (
        <video
          src={item.media.publicUrl}
          aria-label={description}
          controls
          muted
          playsInline
          preload="metadata"
          className={tileStyles}
        />
      ) : (
        <ImageWithPlaceholder
          src={item.media.publicUrl}
          alt={description}
          width={TILE_WIDTH_IN_PIXELS}
          height={TILE_WIDTH_IN_PIXELS}
          sizes={TILE_SIZES}
          responsiveSource={buildResponsiveImageSource(item.media)}
          isPriority={isPriority}
          className={tileStyles}
        />
      )}
      {showsCaption && item.caption ? (
        <figcaption className="text-sm text-muted-foreground">{item.caption}</figcaption>
      ) : null}
    </figure>
  );
}
