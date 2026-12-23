"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, EyeOff, GripVertical, Pencil } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { joinClassNames } from "@/lib/class-names";
import { buildResponsiveImageSource } from "@/lib/media/responsive-image";

import type { HeroSlide } from "../api/hero-slide-schemas";

interface HeroSlideListItemProps {
  slide: HeroSlide;
  isBusy: boolean;
  /** Dragging is off while a filter hides some slides, because the order covers all of them. */
  isReorderDisabled: boolean;
  onToggleActive: (slide: HeroSlide) => void;
}

export function HeroSlideListItem({
  slide,
  isBusy,
  isReorderDisabled,
  onToggleActive,
}: HeroSlideListItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: slide.id,
    disabled: isReorderDisabled,
  });
  const isVideo = slide.desktopMedia?.mediaKind === "video";
  const previewUrl = slide.desktopMedia?.publicUrl ?? null;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={joinClassNames(
        "relative flex flex-col gap-3 rounded-(--radius-card) border border-border bg-card p-4 sm:flex-row sm:items-center",
        isDragging ? "z-10 shadow-lg" : "",
      )}
    >
      <button
        type="button"
        aria-label={`Move ${slide.headline}`}
        disabled={isReorderDisabled}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-soft-surface hover:text-foreground active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" className="size-5" />
      </button>
      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-(--radius-input) bg-soft-surface sm:w-36">
        {previewUrl && isVideo ? (
          <video
            src={previewUrl}
            aria-label={`Preview of ${slide.headline}`}
            muted
            playsInline
            preload="metadata"
            className="absolute inset-0 size-full object-cover"
          />
        ) : previewUrl ? (
          <ImageWithPlaceholder
            src={previewUrl}
            alt={`Preview of ${slide.headline}`}
            width={288}
            height={162}
            responsiveSource={
              slide.desktopMedia ? buildResponsiveImageSource(slide.desktopMedia) : null
            }
            sizes="(min-width: 640px) 144px, 100vw"
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h2 className="truncate font-heading text-lg uppercase">{slide.headline}</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>{isVideo ? "Video" : "Photo"}</Badge>
          <Badge tone={slide.active ? "success" : "warning"}>
            {slide.active ? "Shown on website" : "Hidden"}
          </Badge>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={slide.active ? "warning" : "success"}
          size="small"
          disabled={isBusy}
          aria-label={`${slide.active ? "Hide" : "Show"} ${slide.headline}`}
          onClick={() => onToggleActive(slide)}
        >
          {slide.active ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
          {slide.active ? "Hide" : "Show"}
        </Button>
        <Button variant="info" size="small" renderAsChild>
          <Link href={`/admin/hero-slides/${slide.id}`} aria-label={`Edit ${slide.headline}`}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
        </Button>
      </div>
    </li>
  );
}
