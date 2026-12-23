"use client";

import { Copy, Download, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { TextField } from "@/components/ui/text-field";
import { PersonRowListSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { ApiError } from "@/lib/api/api-error";
import { downloadFile } from "@/lib/download-file";
import { ComboboxField } from "@/components/ui/combobox-field";
import { FilterPanel } from "@/components/ui/filter-panel";
import { SelectedFilterChips } from "@/components/ui/selected-filter-chips";
import { buildFilterChips, countChosenFilters } from "@/lib/navigation/filter-chips";
import { useFilterQueryParameters } from "@/lib/navigation/use-filter-query-parameters";

import { fetchRegistrationsCsv, REGISTRATIONS_PAGE_SIZE } from "../api/registration-api";
import { useRegistrationList } from "../hooks/use-registration-queries";
import { RegistrationListItem } from "./registration-list-item";

const RUNNER_TYPE_OPTIONS = [
  { value: "all", label: "Everyone" },
  { value: "first-timers", label: "First-timers" },
  { value: "returning", label: "Returning runners" },
] as const;

type RunnerType = (typeof RUNNER_TYPE_OPTIONS)[number]["value"];

const DEFAULT_FILTER_VALUES = { search: "", runnerType: "all" };

function normalizeFilterValue(filterName: string, rawValue: string): string {
  if (filterName === "search") {
    return rawValue.slice(0, 100);
  }
  return RUNNER_TYPE_OPTIONS.some((option) => option.value === rawValue) ? rawValue : "all";
}

/** Everyone who registered for one run, with search, export and WhatsApp reminders. */
export function RegistrationsPanel({ run }: { run: Run }) {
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
  const runnerType = appliedValues.runnerType as RunnerType;
  const [isExporting, setIsExporting] = useState(false);

  const { data, isPending, isError, error, refetch } = useRegistrationList(run.id, {
    search: appliedValues.search,
    runnerType,
    page,
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / REGISTRATIONS_PAGE_SIZE)) : 1;
  const isFiltering = countChosenFilters(appliedValues, DEFAULT_FILTER_VALUES) > 0;

  const isPageMissing = data !== undefined && page > totalPages;

  useEffect(() => {
    // After the last registration on the last page goes away, step back to a page that exists.
    if (isPageMissing) {
      goToPage(totalPages, { shouldReplaceHistory: true });
    }
    // The address is only corrected when the list shows it is wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPageMissing]);

  const exportCsv = async () => {
    setIsExporting(true);
    try {
      const { fileBlob, fileName } = await fetchRegistrationsCsv(run.id);
      downloadFile(fileBlob, fileName);
      toast.success("The CSV was downloaded.");
    } catch (exportError) {
      toast.error(
        exportError instanceof ApiError
          ? exportError.message
          : "We could not download the CSV. Please try again.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  const copyNumbers = async () => {
    const numbers = (data?.registrations ?? [])
      .filter((registration) => registration.status === "registered")
      .map((registration) => registration.whatsappNumber);
    if (numbers.length === 0) {
      toast.error("There are no numbers to copy.");
      return;
    }
    try {
      await navigator.clipboard.writeText(numbers.join("\n"));
      toast.success(
        `Copied ${numbers.length} WhatsApp ${numbers.length === 1 ? "number" : "numbers"}.`,
      );
    } catch {
      toast.error("We could not copy the numbers. Please try again.");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">
          {run.registeredCount} registered
          {run.capacity === null ? "" : ` of ${run.capacity} spots`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="small" onClick={() => void copyNumbers()}>
            <Copy aria-hidden="true" className="size-4" />
            {totalPages > 1 ? "Copy numbers on this page" : "Copy numbers"}
          </Button>
          <Button
            variant="secondary"
            size="small"
            disabled={isExporting}
            onClick={() => void exportCsv()}
          >
            <Download aria-hidden="true" className="size-4" />
            {isExporting ? "Preparing…" : "Export CSV"}
          </Button>
        </div>
      </div>

      <FilterPanel
        title="Filters"
        appliedFilterCount={countChosenFilters(appliedValues, DEFAULT_FILTER_VALUES)}
        hasPendingChanges={hasPendingChanges}
        onApply={applyDraft}
        onClear={resetDraft}
      >
        <TextField
          label="Search registrations"
          type="search"
          placeholder="Name, WhatsApp number or Instagram"
          autoComplete="off"
          value={draftValues.search}
          onChange={(event) => changeDraftValue("search", event.target.value)}
        />
        <ComboboxField
          label="Show"
          options={RUNNER_TYPE_OPTIONS}
          value={draftValues.runnerType}
          searchPlaceholder="Search…"
          onValueChange={(newValue) => changeDraftValue("runnerType", newValue)}
        />
      </FilterPanel>
      <SelectedFilterChips
        chips={buildFilterChips({
          appliedValues,
          draftValues,
          defaultValues: DEFAULT_FILTER_VALUES,
          describeFilter: (filterName, value) =>
            filterName === "search"
              ? `Search: ${value}`
              : `Show: ${RUNNER_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? value}`,
          onRemove: resetDraftValue,
        })}
      />

      {isPending ? (
        <PersonRowListSkeleton label="Loading registrations…" count={4} />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof ApiError ? error.message : "We could not load the registrations."
          }
          onRetry={() => void refetch()}
        />
      ) : data.registrations.length === 0 ? (
        <EmptyState
          icon={Users}
          message={isFiltering ? "No one matches your search." : "No one has registered yet."}
        />
      ) : (
        <ul className="screen-enter flex flex-col gap-3">
          {data.registrations.map((registration) => (
            <RegistrationListItem key={registration.id} registration={registration} run={run} />
          ))}
        </ul>
      )}

      {data ? (
        <PaginationControls page={page} totalPages={totalPages} onPageChange={goToPage} />
      ) : null}
    </div>
  );
}
