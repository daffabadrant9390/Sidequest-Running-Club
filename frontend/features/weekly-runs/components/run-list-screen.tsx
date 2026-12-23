"use client";

import { CalendarX, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { MediaRowListSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";
import { ComboboxField } from "@/components/ui/combobox-field";
import { FilterPanel } from "@/components/ui/filter-panel";
import { SelectedFilterChips } from "@/components/ui/selected-filter-chips";
import { buildFilterChips, countChosenFilters } from "@/lib/navigation/filter-chips";
import { useFilterQueryParameters } from "@/lib/navigation/use-filter-query-parameters";

import type { RunStatus } from "../api/run-schemas";
import { RUNS_PAGE_SIZE, type RunListFilter } from "../api/weekly-runs-api";
import { useRunList } from "../hooks/use-run-queries";
import { RunListItem } from "./run-list-item";

const TIMEFRAME_OPTIONS = [
  { value: "upcoming", label: "Upcoming runs" },
  { value: "past", label: "Past runs" },
  { value: "all", label: "All runs" },
] as const;

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
] as const;

const DEFAULT_FILTER_VALUES = { timeframe: "upcoming", status: "all" };

function normalizeFilterValue(filterName: string, rawValue: string): string {
  const options = filterName === "timeframe" ? TIMEFRAME_OPTIONS : STATUS_OPTIONS;
  return options.some((option) => option.value === rawValue)
    ? rawValue
    : (DEFAULT_FILTER_VALUES[filterName as keyof typeof DEFAULT_FILTER_VALUES] ?? rawValue);
}

function describeFilter(filterName: string, value: string): string {
  return filterName === "timeframe"
    ? `Show: ${TIMEFRAME_OPTIONS.find((option) => option.value === value)?.label ?? value}`
    : `Status: ${STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value}`;
}

export function RunListScreen() {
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
  } = useFilterQueryParameters({
    defaultValues: DEFAULT_FILTER_VALUES,
    normalizeValue: normalizeFilterValue,
  });
  const timeframe = appliedValues.timeframe as RunListFilter["timeframe"];
  const status = appliedValues.status as RunStatus | "all";
  const { data, isPending, isError, error, refetch } = useRunList({ timeframe, status, page });

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / RUNS_PAGE_SIZE)) : 1;
  const isFiltering = countChosenFilters(appliedValues, DEFAULT_FILTER_VALUES) > 0;
  const isPageMissing = data !== undefined && page > totalPages;

  useEffect(() => {
    // After the last run on the last page goes away, step back to a page that still exists.
    if (isPageMissing) {
      goToPage(totalPages, { shouldReplaceHistory: true });
    }
    // The address is only corrected when the list shows it is wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPageMissing]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl uppercase">Weekly runs</h1>
        <Button renderAsChild>
          <Link href="/admin/runs/new">
            <Plus aria-hidden="true" className="size-5" />
            New run
          </Link>
        </Button>
      </div>

      <FilterPanel
        title="Filters"
        appliedFilterCount={countChosenFilters(appliedValues, DEFAULT_FILTER_VALUES)}
        hasPendingChanges={hasPendingChanges}
        onApply={applyDraft}
        onClear={resetDraft}
      >
        <ComboboxField
          label="Show"
          options={TIMEFRAME_OPTIONS}
          value={draftValues.timeframe}
          searchPlaceholder="Search…"
          onValueChange={(newTimeframe) => changeDraftValue("timeframe", newTimeframe)}
        />
        <ComboboxField
          label="Status"
          options={STATUS_OPTIONS}
          value={draftValues.status}
          searchPlaceholder="Search…"
          onValueChange={(newStatus) => changeDraftValue("status", newStatus)}
        />
      </FilterPanel>
      <SelectedFilterChips
        chips={buildFilterChips({
          appliedValues,
          draftValues,
          defaultValues: DEFAULT_FILTER_VALUES,
          describeFilter,
          onRemove: resetDraftValue,
        })}
      />

      {isPending ? (
        <MediaRowListSkeleton label="Loading runs…" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the runs."}
          onRetry={() => void refetch()}
        />
      ) : data.runs.length === 0 ? (
        <EmptyState
          icon={CalendarX}
          message={
            isFiltering
              ? "No runs match these filters."
              : "No upcoming runs yet. Create the next one."
          }
        />
      ) : (
        <ul className="screen-enter flex flex-col gap-3">
          {data.runs.map((run) => (
            <RunListItem key={run.id} run={run} />
          ))}
        </ul>
      )}

      {data ? (
        <PaginationControls page={page} totalPages={totalPages} onPageChange={goToPage} />
      ) : null}
    </div>
  );
}
