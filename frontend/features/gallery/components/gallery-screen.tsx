"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowDownUp, Images, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ComboboxField } from "@/components/ui/combobox-field";
import { FilterPanel } from "@/components/ui/filter-panel";
import { SelectedFilterChips } from "@/components/ui/selected-filter-chips";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { ImageGridSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";
import { useFilterQueryParameters } from "@/lib/navigation/use-filter-query-parameters";

import { deleteGalleryItem, GALLERY_PAGE_SIZE } from "../api/gallery-api";
import {
  galleryVisibilitySchema,
  type GalleryItem,
  type GalleryVisibility,
} from "../api/gallery-schemas";
import { GALLERY_QUERY_KEY, useGalleryList } from "../hooks/use-gallery";
import { GalleryItemCard } from "./gallery-item-card";
import { GalleryItemDialog } from "./gallery-item-dialog";
import { GalleryUploadDialog } from "./gallery-upload-dialog";

const DEFAULT_FILTER_VALUES = { tag: "", visibility: "all" };
const VISIBILITY_CHIP_LABELS: Record<GalleryVisibility, string> = {
  all: "All items",
  shown: "Shown on website",
  hidden: "Hidden",
};

/** A visibility typed into the address that does not exist becomes "all". */
function normalizeFilterValue(filterName: string, rawValue: string): string {
  if (filterName === "visibility") {
    return galleryVisibilitySchema.safeParse(rawValue).success ? rawValue : "all";
  }
  return rawValue.trim();
}

function pluralize(count: number, singular: string): string {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}

export function GalleryScreen() {
  const queryClient = useQueryClient();
  const {
    appliedValues,
    draftValues,
    page,
    hasPendingChanges,
    changeDraftValue,
    resetDraftValue,
    resetDraft,
    applyDraft,
    goToPage,
    replaceAppliedValues,
  } = useFilterQueryParameters({
    defaultValues: DEFAULT_FILTER_VALUES,
    normalizeValue: normalizeFilterValue,
  });
  const tagFilter = appliedValues.tag;
  const visibilityFilter = appliedValues.visibility as GalleryVisibility;
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [itemBeingEdited, setItemBeingEdited] = useState<GalleryItem | null>(null);
  const [itemBeingDeleted, setItemBeingDeleted] = useState<GalleryItem | null>(null);
  const { data, isPending, isError, error, refetch } = useGalleryList({
    tag: tagFilter,
    visibility: visibilityFilter,
    page,
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / GALLERY_PAGE_SIZE)) : 1;
  const existingTags = data?.tags.map((tagCount) => tagCount.tag) ?? [];
  const tagOptions = [
    { value: "", label: "All tags" },
    ...(data?.tags.map((tagCount) => ({
      value: tagCount.tag,
      label: `${tagCount.tag} (${tagCount.itemCount})`,
    })) ?? []),
  ];
  const visibilityOptions = [
    { value: "all", label: "All items" },
    { value: "shown", label: `Shown on website (${data?.shownCount ?? 0})` },
    { value: "hidden", label: `Hidden (${data?.hiddenCount ?? 0})` },
  ];

  const isTagUnknown =
    data !== undefined &&
    tagFilter !== "" &&
    !data.tags.some((tagCount) => tagCount.tag === tagFilter);
  const isPageMissing = data !== undefined && page > totalPages;

  useEffect(() => {
    // A tag that no longer has items cannot stay in the address.
    if (isTagUnknown) {
      replaceAppliedValues({ ...appliedValues, tag: "" });
    } else if (isPageMissing) {
      // After the last item of the last page goes away, step back to a page that still exists.
      goToPage(totalPages, { shouldReplaceHistory: true });
    }
    // The address is only corrected when the list shows it is wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTagUnknown, isPageMissing]);

  const selectedFilterChips = [
    ...(appliedValues.tag === ""
      ? []
      : [
          {
            id: "tag",
            label: `Tag: ${appliedValues.tag}`,
            isChangePending: draftValues.tag !== appliedValues.tag,
            onRemove: () => resetDraftValue("tag"),
          },
        ]),
    ...(appliedValues.visibility === "all"
      ? []
      : [
          {
            id: "visibility",
            label: `Visibility: ${VISIBILITY_CHIP_LABELS[appliedValues.visibility as GalleryVisibility]}`,
            isChangePending: draftValues.visibility !== appliedValues.visibility,
            onRemove: () => resetDraftValue("visibility"),
          },
        ]),
  ];

  const removeItem = async () => {
    if (!itemBeingDeleted) {
      return;
    }
    try {
      await deleteGalleryItem(itemBeingDeleted.id);
      await queryClient.invalidateQueries({ queryKey: GALLERY_QUERY_KEY });
      toast.success("Deleted from the gallery.");
      setItemBeingDeleted(null);
    } catch (deleteError) {
      setItemBeingDeleted(null);
      toast.error(
        deleteError instanceof ApiError
          ? deleteError.message
          : "Something went wrong. Please try again.",
      );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl uppercase">Gallery</h1>
          {data ? (
            <p className="text-muted-foreground">
              {pluralize(data.photoCount + data.videoCount, "item")} ·{" "}
              {pluralize(data.photoCount, "photo")}, {pluralize(data.videoCount, "video")}
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" renderAsChild>
            <Link href="/admin/gallery/arrange">
              <ArrowDownUp aria-hidden="true" className="size-5" />
              Arrange
            </Link>
          </Button>
          <Button onClick={() => setIsUploadDialogOpen(true)}>
            <Upload aria-hidden="true" className="size-5" />
            Upload
          </Button>
        </div>
      </div>

      {data && data.shownCount + data.hiddenCount > 0 ? (
        <>
          <FilterPanel
            title="Filters"
            appliedFilterCount={(tagFilter === "" ? 0 : 1) + (visibilityFilter === "all" ? 0 : 1)}
            hasPendingChanges={hasPendingChanges}
            onApply={applyDraft}
            onClear={resetDraft}
          >
            <ComboboxField
              label="Tag"
              options={tagOptions}
              value={draftValues.tag}
              searchPlaceholder="Search tags…"
              emptyMessage="No tag found."
              onValueChange={(newTag) => changeDraftValue("tag", newTag)}
            />
            <ComboboxField
              label="Website visibility"
              options={visibilityOptions}
              value={draftValues.visibility}
              searchPlaceholder="Search…"
              onValueChange={(newVisibility) => changeDraftValue("visibility", newVisibility)}
            />
          </FilterPanel>
          <SelectedFilterChips chips={selectedFilterChips} />
        </>
      ) : null}

      {isPending ? (
        <ImageGridSkeleton label="Loading the gallery…" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the gallery."}
          onRetry={() => void refetch()}
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={Images}
          message={
            data.shownCount + data.hiddenCount === 0
              ? "The gallery is empty. Upload photos or videos to show them on the website."
              : "No items match these filters."
          }
        />
      ) : (
        <ul className="screen-enter grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {data.items.map((item) => (
            <GalleryItemCard
              key={item.id}
              item={item}
              onEdit={setItemBeingEdited}
              onDelete={setItemBeingDeleted}
            />
          ))}
        </ul>
      )}

      {data ? (
        <PaginationControls page={page} totalPages={totalPages} onPageChange={goToPage} />
      ) : null}

      {isUploadDialogOpen ? (
        <GalleryUploadDialog
          existingTags={existingTags}
          onClose={() => setIsUploadDialogOpen(false)}
        />
      ) : null}
      {itemBeingEdited ? (
        <GalleryItemDialog
          item={itemBeingEdited}
          existingTags={existingTags}
          onClose={() => setItemBeingEdited(null)}
        />
      ) : null}
      {itemBeingDeleted ? (
        <ConfirmDialog
          title="Delete from gallery"
          description="This removes the photo or video from the gallery and from the website. It cannot be undone."
          confirmLabel="Delete"
          onClose={() => setItemBeingDeleted(null)}
          onConfirm={removeItem}
        />
      ) : null}
    </div>
  );
}
