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
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import { GalleryHorizontal, Plus, SearchX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ComboboxField } from "@/components/ui/combobox-field";
import { FilterPanel } from "@/components/ui/filter-panel";
import { SelectedFilterChips } from "@/components/ui/selected-filter-chips";
import { MediaRowListSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";
import { useFilterQueryParameters } from "@/lib/navigation/use-filter-query-parameters";

import { reorderHeroSlides, updateHeroSlide } from "../api/hero-slide-api";
import {
  MAX_ACTIVE_HERO_SLIDES,
  RECOMMENDED_MIN_ACTIVE_HERO_SLIDES,
  type HeroSlide,
  type HeroSlideVisibility,
} from "../api/hero-slide-schemas";
import { HERO_SLIDES_QUERY_KEY, useHeroSlides } from "../hooks/use-hero-slides";
import { HeroSlideListItem } from "./hero-slide-list-item";

const DEFAULT_FILTER_VALUES = { visibility: "all" };
const VISIBILITY_VALUES = ["all", "shown", "hidden"];

function normalizeFilterValue(_filterName: string, rawValue: string): string {
  return VISIBILITY_VALUES.includes(rawValue) ? rawValue : "all";
}

function describeFailure(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
}

export function HeroSlideListScreen() {
  const queryClient = useQueryClient();
  const {
    appliedValues,
    draftValues,
    hasPendingChanges,
    changeDraftValue,
    resetDraftValue,
    resetDraft,
    applyDraft,
  } = useFilterQueryParameters({
    defaultValues: DEFAULT_FILTER_VALUES,
    normalizeValue: normalizeFilterValue,
  });
  const visibilityFilter = appliedValues.visibility as HeroSlideVisibility;
  const { data: slideList, isPending, isError, error, refetch } = useHeroSlides(visibilityFilter);
  const slides = slideList?.slides;
  const [isBusy, setIsBusy] = useState(false);
  // The order the admin is arranging. It is only sent to the server by "Save order".
  const [draftOrderIds, setDraftOrderIds] = useState<string[] | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const savedIds = slides?.map((slide) => slide.id) ?? [];
  // A draft only counts while it still lists exactly the slides that exist.
  const isDraftUsable =
    draftOrderIds !== null &&
    draftOrderIds.length === savedIds.length &&
    savedIds.every((slideId) => draftOrderIds.includes(slideId));
  const shownSlides =
    slides && isDraftUsable && draftOrderIds
      ? draftOrderIds.flatMap((slideId) => slides.filter((slide) => slide.id === slideId))
      : (slides ?? []);
  // The order covers every slide, so it can only be changed while nothing is filtered out.
  const isReorderDisabled = visibilityFilter !== "all";
  const hasUnsavedOrder =
    !isReorderDisabled &&
    isDraftUsable &&
    draftOrderIds.some((slideId, index) => slideId !== savedIds[index]);

  const activeCount = slideList?.shownCount ?? 0;
  const hiddenCount = slideList?.hiddenCount ?? 0;

  const runChange = async (change: () => Promise<unknown>, successMessage: string) => {
    setIsBusy(true);
    try {
      await change();
      await queryClient.invalidateQueries({ queryKey: HERO_SLIDES_QUERY_KEY });
      toast.success(successMessage);
      return true;
    } catch (changeError) {
      toast.error(describeFailure(changeError));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (isReorderDisabled || !over || active.id === over.id) {
      return;
    }
    const currentIds = shownSlides.map((slide) => slide.id);
    setDraftOrderIds(
      arrayMove(
        currentIds,
        currentIds.indexOf(String(active.id)),
        currentIds.indexOf(String(over.id)),
      ),
    );
  };

  const saveOrder = async () => {
    const isSaved = await runChange(
      () => reorderHeroSlides(shownSlides.map((slide) => slide.id)),
      "Saved the new order.",
    );
    if (isSaved) {
      setDraftOrderIds(null);
    }
  };

  const toggleActive = (slide: HeroSlide) =>
    runChange(
      () => updateHeroSlide(slide.id, { active: !slide.active }),
      slide.active
        ? `"${slide.headline}" is hidden from the website.`
        : `"${slide.headline}" is shown on the website.`,
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl uppercase">Hero slides</h1>
        <div className="flex flex-wrap gap-2">
          {hasUnsavedOrder ? (
            <>
              <Button variant="ghost" disabled={isBusy} onClick={() => setDraftOrderIds(null)}>
                Reset
              </Button>
              <Button variant="success" disabled={isBusy} onClick={() => void saveOrder()}>
                {isBusy ? "Saving…" : "Save order"}
              </Button>
            </>
          ) : null}
          <Button renderAsChild>
            <Link href="/admin/hero-slides/new">
              <Plus aria-hidden="true" className="size-5" />
              Add slide
            </Link>
          </Button>
        </div>
      </div>

      {slideList ? (
        <p className="text-muted-foreground">
          {activeCount} of {MAX_ACTIVE_HERO_SLIDES} slides are showing on the website. The first one
          is the picture visitors see first. Drag the handle of a slide to change the order, then
          press Save order.{isReorderDisabled ? " Clear the filter to change the order." : ""}
        </p>
      ) : null}
      {slideList && activeCount < RECOMMENDED_MIN_ACTIVE_HERO_SLIDES ? (
        <p
          role="note"
          className="rounded-(--radius-input) bg-warning-surface px-4 py-3 text-sm font-medium text-warning"
        >
          The hero looks best with at least {RECOMMENDED_MIN_ACTIVE_HERO_SLIDES} slides showing.
        </p>
      ) : null}

      {slideList && slideList.totalCount > 0 ? (
        <>
          <FilterPanel
            title="Filters"
            appliedFilterCount={visibilityFilter === "all" ? 0 : 1}
            hasPendingChanges={hasPendingChanges}
            onApply={applyDraft}
            onClear={resetDraft}
          >
            <ComboboxField
              label="Website visibility"
              options={[
                { value: "all", label: "All slides" },
                { value: "shown", label: `Shown on website (${activeCount})` },
                { value: "hidden", label: `Hidden (${hiddenCount})` },
              ]}
              value={draftValues.visibility}
              searchPlaceholder="Search…"
              onValueChange={(newVisibility) => changeDraftValue("visibility", newVisibility)}
            />
          </FilterPanel>
          <SelectedFilterChips
            chips={
              appliedValues.visibility === "all"
                ? []
                : [
                    {
                      id: "visibility",
                      label: `Visibility: ${appliedValues.visibility === "shown" ? "Shown on website" : "Hidden"}`,
                      isChangePending: draftValues.visibility !== appliedValues.visibility,
                      onRemove: () => resetDraftValue("visibility"),
                    },
                  ]
            }
          />
        </>
      ) : null}

      {isPending ? (
        <MediaRowListSkeleton label="Loading the slides…" hasHandle />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the slides."}
          onRetry={() => void refetch()}
        />
      ) : slideList.totalCount === 0 ? (
        <EmptyState
          icon={GalleryHorizontal}
          message={"No slides yet. Add one to fill the top of the home page."}
        />
      ) : shownSlides.length === 0 ? (
        <EmptyState icon={SearchX} message={"No slides match this filter."} />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
            items={shownSlides.map((slide) => slide.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="screen-enter flex flex-col gap-3">
              {shownSlides.map((slide) => (
                <HeroSlideListItem
                  key={slide.id}
                  slide={slide}
                  isBusy={isBusy}
                  isReorderDisabled={isReorderDisabled}
                  onToggleActive={(chosenSlide) => void toggleActive(chosenSlide)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
