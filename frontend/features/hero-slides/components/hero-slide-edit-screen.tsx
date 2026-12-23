"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { FormSkeleton } from "@/components/ui/skeleton-patterns";
import { ErrorState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";

import { useHeroSlides } from "../hooks/use-hero-slides";
import { HeroSlideForm } from "./hero-slide-form";

/** The page for one slide: a blank form for a new one, or the saved values of an existing one. */
export function HeroSlideEditScreen({ slideId }: { slideId: string | null }) {
  const { data: slideList, isPending, isError, error, refetch } = useHeroSlides();
  const slide = slideId
    ? slideList?.slides.find((existingSlide) => existingSlide.id === slideId)
    : null;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link
        href="/admin/hero-slides"
        className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Hero slides
      </Link>
      <h1 className="font-heading text-2xl sm:text-3xl uppercase">
        {slideId ? "Edit slide" : "Add slide"}
      </h1>

      {slideId === null ? (
        <HeroSlideForm mode="create" />
      ) : isPending ? (
        <FormSkeleton label="Loading the slide…" fieldCount={6} />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load this slide."}
          onRetry={() => void refetch()}
        />
      ) : slide ? (
        <HeroSlideForm mode="edit" slide={slide} />
      ) : (
        <p role="alert" className="text-accent">
          This slide does not exist. It may have been deleted.
        </p>
      )}
    </div>
  );
}
