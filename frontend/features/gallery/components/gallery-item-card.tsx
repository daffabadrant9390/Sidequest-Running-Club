"use client";

import { Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";

import { buildResponsiveImageSource } from "@/lib/media/responsive-image";

import type { GalleryItem } from "../api/gallery-schemas";

interface GalleryItemCardProps {
  item: GalleryItem;
  onEdit: (item: GalleryItem) => void;
  onDelete: (item: GalleryItem) => void;
}

export function GalleryItemCard({ item, onEdit, onDelete }: GalleryItemCardProps) {
  const isVideo = item.media?.mediaKind === "video";
  const previewUrl = item.media?.publicUrl ?? null;
  const label = item.caption ?? item.tag;

  return (
    <li className="flex flex-col overflow-hidden rounded-(--radius-card) border border-border bg-card">
      <div className="relative aspect-square overflow-hidden bg-soft-surface">
        {previewUrl && isVideo ? (
          <video
            src={previewUrl}
            aria-label={`Preview of ${label}`}
            muted
            playsInline
            preload="metadata"
            className="absolute inset-0 size-full object-cover"
          />
        ) : previewUrl ? (
          <ImageWithPlaceholder
            src={previewUrl}
            alt={item.altText ?? item.caption ?? ""}
            width={400}
            height={400}
            responsiveSource={item.media ? buildResponsiveImageSource(item.media) : null}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
        {isVideo ? (
          <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
            Video
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex flex-wrap gap-1.5">
          <Badge>{item.tag}</Badge>
          <Badge tone={item.published ? "success" : "warning"}>
            {item.published ? "Shown on website" : "Hidden"}
          </Badge>
        </div>
        {item.caption ? <p className="text-sm">{item.caption}</p> : null}
        <div className="mt-auto flex gap-2">
          <Button
            variant="info"
            size="small"
            aria-label={`Edit ${label}`}
            onClick={() => onEdit(item)}
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Button>
          <Button
            variant="danger"
            size="small"
            aria-label={`Delete ${label}`}
            onClick={() => onDelete(item)}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Delete
          </Button>
        </div>
      </div>
    </li>
  );
}
