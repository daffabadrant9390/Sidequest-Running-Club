"use client";

import { getImageProps } from "next/image";
import { useState } from "react";

import type { HeroSlide } from "@/features/hero-slides/api/hero-slide-schemas";
import {
  buildResponsiveImageSource,
  createResponsiveImageLoader,
} from "@/lib/media/responsive-image";
import { useMediaQuery } from "@/lib/use-media-query";

type HeroMedia = NonNullable<HeroSlide["desktopMedia"]>;

const DESKTOP_QUERY = "(min-width: 768px)";

interface HeroSlideVisualProps {
  slide: HeroSlide;
  /** The slide on screen. Only its video plays. */
  isActive: boolean;
  /** The first slide is the biggest thing on the page, so its picture is loaded first. */
  isFirstSlide: boolean;
  /** False when the visitor prefers less motion. Videos then stay on their first frame. */
  canAnimate: boolean;
  /** False for a slide that is not near the front yet, so its picture is not downloaded early. */
  shouldLoad?: boolean;
}

/** Shimmers behind the picture or video, so the space is never an empty black box while it loads. */
function LoadingShimmer() {
  return <div aria-hidden="true" className="skeleton absolute inset-0 rounded-none" />;
}

function buildImageProps(
  media: HeroMedia,
  slide: HeroSlide,
  isFirstSlide: boolean,
  mustUseFullSize: boolean,
) {
  const responsiveSource = buildResponsiveImageSource(media);
  const hasSmallerCopies = !mustUseFullSize && (responsiveSource?.smallerVersions.length ?? 0) > 0;
  const { props } = getImageProps({
    src: media.publicUrl ?? "",
    alt: slide.altText,
    fill: true,
    sizes: "100vw",
    ...(isFirstSlide ? { priority: true } : {}),
    ...(hasSmallerCopies && responsiveSource
      ? { loader: createResponsiveImageLoader(responsiveSource) }
      : { unoptimized: true }),
  });
  return {
    ...props,
    style: { ...props.style, objectPosition: `${slide.focusX}% ${slide.focusY}%` },
  };
}

/**
 * The picture or video behind the words of a slide. Photos use a picture element, so a phone loads
 * the portrait version and a computer the wide one, and only one of them is downloaded. Videos wait
 * for the browser to know the screen, so the wrong one is never downloaded.
 */
export function HeroSlideVisual({
  slide,
  isActive,
  isFirstSlide,
  canAnimate,
  shouldLoad = true,
}: HeroSlideVisualProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  // A smaller copy that is listed but missing in storage would leave a broken picture on a phone,
  // so when any picture fails, the full size files are used instead.
  const [mustUseFullSize, setMustUseFullSize] = useState(false);
  const desktopMedia = slide.desktopMedia ?? slide.mobileMedia;
  const mobileMedia = slide.mobileMedia ?? slide.desktopMedia;

  if (
    !shouldLoad ||
    !desktopMedia ||
    !mobileMedia ||
    !desktopMedia.publicUrl ||
    !mobileMedia.publicUrl
  ) {
    return null;
  }

  if (desktopMedia.mediaKind === "image" && mobileMedia.mediaKind === "image") {
    const desktopImage = buildImageProps(desktopMedia, slide, isFirstSlide, mustUseFullSize);
    const mobileImage = buildImageProps(mobileMedia, slide, isFirstSlide, mustUseFullSize);
    return (
      <>
        <LoadingShimmer />
        <picture key={mustUseFullSize ? "full-size" : "smaller-copies"}>
          <source
            media={DESKTOP_QUERY}
            srcSet={desktopImage.srcSet ?? desktopImage.src}
            sizes="100vw"
          />
          {/* A picture element needs a plain img. The props come from next/image, so the loader and sizes still apply. */}
          <img
            {...mobileImage}
            alt={slide.altText}
            onError={() => setMustUseFullSize(true)}
            className="absolute inset-0 size-full object-cover"
          />
        </picture>
      </>
    );
  }

  const chosenMedia = isDesktop ? desktopMedia : mobileMedia;
  if (isDesktop === null || !isActive || chosenMedia.mediaKind !== "video") {
    return null;
  }
  return (
    <>
      <LoadingShimmer />
      <video
        key={chosenMedia.id}
        src={chosenMedia.publicUrl ?? undefined}
        aria-label={slide.altText}
        muted
        loop
        playsInline
        autoPlay={canAnimate}
        preload="metadata"
        className="absolute inset-0 size-full object-cover"
        style={{ objectPosition: `${slide.focusX}% ${slide.focusY}%` }}
      />
    </>
  );
}
