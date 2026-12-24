"use client";

import { PersonRunning } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { joinClassNames } from "@/lib/class-names";
import { useImageLoaded } from "@/lib/use-image-loaded";
import {
  createResponsiveImageLoader,
  type ResponsiveImageSource,
} from "@/lib/media/responsive-image";

interface ImageWithPlaceholderProps {
  src: string;
  /** Leave empty for a decorative image. */
  alt: string;
  width: number;
  height: number;
  className?: string;
  /** Size of the running icon in the placeholder. */
  iconClassName?: string;
  /** Shows a short explanation under the icon. Use it where the picture is the main content. */
  showMessage?: boolean;
  /** Smaller copies of the photo. With them the browser loads a size that fits the screen. */
  responsiveSource?: ResponsiveImageSource | null;
  /** How wide the image is on screen, such as "(min-width: 768px) 33vw, 50vw". */
  sizes?: string;
  /** Loads the image first. Use it for the big picture at the top of a page. */
  isPriority?: boolean;
}

/**
 * A remote image. When it cannot be loaded (wrong address, no access, no network) a gray
 * rounded box with a running icon is shown instead of the browser's broken-image symbol. While
 * the picture is still loading, a shimmering placeholder fills its space.
 */
export function ImageWithPlaceholder({
  src,
  alt,
  width,
  height,
  className,
  iconClassName = "size-8",
  showMessage = false,
  responsiveSource = null,
  sizes,
  isPriority = false,
}: ImageWithPlaceholderProps) {
  const { isLoaded, imageRef, handleLoad } = useImageLoaded();
  const [failedSource, setFailedSource] = useState<string | null>(null);
  // A photo uploaded before smaller copies existed has none of them in storage. When a copy cannot
  // be loaded, the full size file is tried before giving up.
  const [fullSizeFallbackSource, setFullSizeFallbackSource] = useState<string | null>(null);

  if (failedSource === src) {
    return (
      <div
        {...(alt
          ? { role: "img", "aria-label": `${alt} (could not be loaded)` }
          : { "aria-hidden": true })}
        className={joinClassNames(
          "flex flex-col items-center justify-center gap-2 rounded-(--radius-input) bg-border/60 text-muted-foreground",
          className,
        )}
      >
        <PersonRunning aria-hidden="true" className={iconClassName} />
        {showMessage ? <span className="text-sm">Image could not be loaded</span> : null}
      </div>
    );
  }

  const hasSmallerCopies =
    responsiveSource !== null &&
    responsiveSource.smallerVersions.length > 0 &&
    fullSizeFallbackSource !== src;

  return (
    <Image
      key={hasSmallerCopies ? "smaller-copies" : "full-size"}
      src={src}
      alt={alt}
      width={width}
      height={height}
      {...(hasSmallerCopies
        ? { loader: createResponsiveImageLoader(responsiveSource), ...(sizes ? { sizes } : {}) }
        : { unoptimized: true })}
      {...(isPriority ? { priority: true } : {})}
      ref={imageRef}
      onLoad={handleLoad}
      onError={() => {
        if (hasSmallerCopies) {
          setFullSizeFallbackSource(src);
        } else {
          setFailedSource(src);
        }
      }}
      className={joinClassNames(isLoaded ? undefined : "skeleton", className)}
    />
  );
}
