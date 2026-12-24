"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { HeroSlide } from "@/features/hero-slides/api/hero-slide-schemas";
import { joinClassNames } from "@/lib/class-names";
import { useMediaQuery } from "@/lib/use-media-query";

import { HeroSlideVisual } from "./hero-slide-visual";

const SLIDE_DURATION_MS = 6_000;

const controlButtonStyles =
  "flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60";

function SlideButton({ slide }: { slide: HeroSlide }) {
  if (!slide.buttonLabel || !slide.buttonUrl) {
    return null;
  }
  const isOnThisSite = slide.buttonUrl.startsWith("/");
  return (
    <Button renderAsChild className="mt-6 self-start">
      {isOnThisSite ? (
        <Link href={slide.buttonUrl}>{slide.buttonLabel}</Link>
      ) : (
        <a href={slide.buttonUrl} target="_blank" rel="noopener noreferrer">
          {slide.buttonLabel}
        </a>
      )}
    </Button>
  );
}

/**
 * The big carousel at the top of the home page. Every slide is in the page from the start, so
 * search engines read all headlines. It moves by itself, stops when the visitor points at it or
 * pauses it, and stays still for people who prefer less motion.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  // A slide's picture is downloaded when it is the next one to show, so the first picture does not
  // compete with the others. Once a slide has been near the front its picture stays.
  const [nearFrontIndexes, setNearFrontIndexes] = useState<ReadonlySet<number>>(new Set([0]));
  const [isPausedByVisitor, setIsPausedByVisitor] = useState(false);
  const [isPointedAt, setIsPointedAt] = useState(false);
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const canAnimate = prefersReducedMotion !== true;
  const hasSeveralSlides = slides.length > 1;
  const nextIndex = (activeIndex + 1) % slides.length;
  if (!nearFrontIndexes.has(activeIndex) || !nearFrontIndexes.has(nextIndex)) {
    setNearFrontIndexes(new Set([...nearFrontIndexes, activeIndex, nextIndex]));
  }
  const isMoving = hasSeveralSlides && canAnimate && !isPausedByVisitor && !isPointedAt;

  useEffect(() => {
    if (!isMoving) {
      return;
    }
    const timer = window.setTimeout(
      () => setActiveIndex((currentIndex) => (currentIndex + 1) % slides.length),
      SLIDE_DURATION_MS,
    );
    return () => window.clearTimeout(timer);
  }, [activeIndex, isMoving, slides.length]);

  const showSlide = (index: number) => setActiveIndex((index + slides.length) % slides.length);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Moments from Sidequest"
      className="relative isolate h-[clamp(420px,64svh,640px)] overflow-hidden bg-black text-white md:h-[clamp(520px,70svh,760px)]"
      onMouseEnter={() => setIsPointedAt(true)}
      onMouseLeave={() => setIsPointedAt(false)}
      onFocus={() => setIsPointedAt(true)}
      onBlur={() => setIsPointedAt(false)}
    >
      {slides.map((slide, index) => {
        const isActive = index === activeIndex;
        return (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}`}
            aria-hidden={!isActive}
            inert={!isActive}
            className={joinClassNames(
              "absolute inset-0 transition-opacity duration-700",
              isActive ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <HeroSlideVisual
              slide={slide}
              isActive={isActive}
              isFirstSlide={index === 0}
              canAnimate={canAnimate}
              shouldLoad={nearFrontIndexes.has(index)}
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-black/10" />
            <div className="absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-[1240px] flex-col px-4 sm:px-5 pb-28 md:px-10 md:pb-32">
              <p className="max-w-3xl font-heading text-display leading-[0.95] break-words uppercase">
                {slide.headline}
              </p>
              {slide.subtitle ? (
                <p className="mt-4 max-w-xl text-base sm:text-lg text-white/85">{slide.subtitle}</p>
              ) : null}
              <SlideButton slide={slide} />
            </div>
          </div>
        );
      })}

      {hasSeveralSlides ? (
        <div className="absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-5 pb-6 md:px-10 md:pb-8">
          <div className="flex items-center gap-1" role="group" aria-label="Choose a slide">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Show slide ${index + 1}: ${slide.headline}`}
                aria-current={index === activeIndex}
                onClick={() => showSlide(index)}
                className="flex size-11 cursor-pointer items-center justify-center"
              >
                <span
                  className={joinClassNames(
                    "h-1.5 rounded-full bg-white transition-all",
                    index === activeIndex ? "w-8" : "w-3 opacity-50",
                  )}
                />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {canAnimate ? (
              <button
                type="button"
                aria-label={isPausedByVisitor ? "Play the slideshow" : "Pause the slideshow"}
                onClick={() => setIsPausedByVisitor((wasPaused) => !wasPaused)}
                className={controlButtonStyles}
              >
                {isPausedByVisitor ? (
                  <Play aria-hidden="true" className="size-5" />
                ) : (
                  <Pause aria-hidden="true" className="size-5" />
                )}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => showSlide(activeIndex - 1)}
              className={controlButtonStyles}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => showSlide(activeIndex + 1)}
              className={controlButtonStyles}
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
