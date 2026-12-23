"use client";

import { getImageProps } from "next/image";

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
}

function buildImageProps(media: HeroMedia, slide: HeroSlide, isFirstSlide: boolean) {
  const responsiveSource = buildResponsiveImageSource(media);
  const hasSmallerCopies = (responsiveSource?.smallerVersions.length ?? 0) > 0;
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
}: HeroSlideVisualProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const desktopMedia = slide.desktopMedia ?? slide.mobileMedia;
  const mobileMedia = slide.mobileMedia ?? slide.desktopMedia;

  if (!desktopMedia || !mobileMedia || !desktopMedia.publicUrl || !mobileMedia.publicUrl) {
    return null;
  }

  if (desktopMedia.mediaKind === "image" && mobileMedia.mediaKind === "image") {
    const desktopImage = buildImageProps(desktopMedia, slide, isFirstSlide);
    const mobileImage = buildImageProps(mobileMedia, slide, isFirstSlide);
    return (
      <picture>
        <source
          media={DESKTOP_QUERY}
          srcSet={desktopImage.srcSet ?? desktopImage.src}
          sizes="100vw"
        />
        {/* A picture element needs a plain img. The props come from next/image, so the loader and sizes still apply. */}
        <img
          {...mobileImage}
          alt={slide.altText}
          className="absolute inset-0 size-full object-cover"
        />
      </picture>
    );
  }

  const chosenMedia = isDesktop ? desktopMedia : mobileMedia;
  if (isDesktop === null || !isActive || chosenMedia.mediaKind !== "video") {
    return null;
  }
  return (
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
  );
}
