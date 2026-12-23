"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, GripVertical, Images } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageWithPlaceholder } from "@/components/ui/image-with-placeholder";
import { ImageGridSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";
import { joinClassNames } from "@/lib/class-names";
import { buildResponsiveImageSource } from "@/lib/media/responsive-image";

import { listEveryGalleryItem, saveGalleryOrder } from "../api/gallery-api";
import type { GalleryItem } from "../api/gallery-schemas";
import { GALLERY_QUERY_KEY } from "../hooks/use-gallery";

function SortableGalleryTile({ item, position }: { item: GalleryItem; position: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const isVideo = item.media?.mediaKind === "video";
  const previewUrl = item.media?.publicUrl ?? null;
  const label = item.caption ?? item.tag;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={joinClassNames(
        "relative overflow-hidden rounded-(--radius-card) border border-border bg-card",
        isDragging ? "z-10 shadow-lg" : "",
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-soft-surface">
        {previewUrl && isVideo ? (
          <video
            src={previewUrl}
            aria-hidden="true"
            muted
            playsInline
            preload="metadata"
            className="pointer-events-none absolute inset-0 size-full object-cover"
          />
        ) : previewUrl ? (
          <ImageWithPlaceholder
            src={previewUrl}
            alt=""
            width={300}
            height={300}
            responsiveSource={item.media ? buildResponsiveImageSource(item.media) : null}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="pointer-events-none absolute inset-0 size-full object-cover"
          />
        ) : null}
        <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
          {position}
        </span>
        {isVideo ? (
          <span className="absolute top-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
            Video
          </span>
        ) : null}
      </div>
      <div className="flex items-center gap-2 p-2">
        <button
          type="button"
          aria-label={`Move ${label}`}
          className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-soft-surface hover:text-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical aria-hidden="true" className="size-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{label}</p>
          <Badge>{item.tag}</Badge>
        </div>
      </div>
    </li>
  );
}

/**
 * Lets the admin drag photos and videos into a new order. Nothing is saved until the admin presses
 * "Save order", so a slip of the hand never changes the website.
 */
export function GalleryArrangeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...GALLERY_QUERY_KEY, "arrange"],
    queryFn: listEveryGalleryItem,
    // The arranged list is a local draft, so a background refetch must not replace it.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
  const [arrangedItems, setArrangedItems] = useState<GalleryItem[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const items = arrangedItems ?? data ?? [];
  const hasChanges =
    arrangedItems !== null &&
    data !== undefined &&
    arrangedItems.some((item, index) => item.id !== data[index]?.id);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    const currentItems = arrangedItems ?? data ?? [];
    const fromIndex = currentItems.findIndex((item) => item.id === active.id);
    const toIndex = currentItems.findIndex((item) => item.id === over.id);
    setArrangedItems(arrayMove(currentItems, fromIndex, toIndex));
  };

  const saveOrder = async () => {
    setIsSaving(true);
    try {
      await saveGalleryOrder(items.map((item) => item.id));
      await queryClient.invalidateQueries({ queryKey: GALLERY_QUERY_KEY });
      toast.success("Saved the new order.");
      router.push("/admin/gallery");
    } catch (saveError) {
      toast.error(
        saveError instanceof ApiError
          ? saveError.message
          : "Something went wrong. Please try again.",
      );
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/gallery"
            className="mb-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to gallery
          </Link>
          <h1 className="font-heading text-2xl sm:text-3xl uppercase">Arrange gallery</h1>
          <p className="text-muted-foreground">
            Drag the handle of an item to move it. The first item is shown first on the website. The
            new order is only used after you press Save order.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            disabled={!hasChanges || isSaving}
            onClick={() => setArrangedItems(null)}
          >
            Reset
          </Button>
          <Button variant="success" disabled={!hasChanges || isSaving} onClick={saveOrder}>
            {isSaving ? "Saving…" : "Save order"}
          </Button>
        </div>
      </div>

      {isPending ? (
        <ImageGridSkeleton label="Loading the gallery…" hasCaption={false} />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the gallery."}
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Images}
          message={"The gallery is empty, so there is nothing to arrange."}
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {items.map((item, index) => (
                <SortableGalleryTile key={item.id} item={item} position={index + 1} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
