"use client";

import { MessageSquare } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PaginationControls } from "@/components/ui/pagination-controls";
import { MessageListSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ApiError } from "@/lib/api/api-error";
import { ComboboxField } from "@/components/ui/combobox-field";
import { FilterPanel } from "@/components/ui/filter-panel";
import { SelectedFilterChips } from "@/components/ui/selected-filter-chips";
import { buildFilterChips, countChosenFilters } from "@/lib/navigation/filter-chips";
import { useFilterQueryParameters } from "@/lib/navigation/use-filter-query-parameters";

import { MESSAGES_PAGE_SIZE, updateContactMessageStatus } from "../api/contact-message-api";
import type { ContactMessage, ContactMessageStatus } from "../api/contact-message-schemas";
import { MESSAGES_QUERY_KEY, useContactMessageList } from "../hooks/use-contact-messages";
import { ContactMessageItem } from "./contact-message-item";

const FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "archived", label: "Archived" },
] as const;

const DEFAULT_FILTER_VALUES = { status: "all" };

function normalizeFilterValue(_filterName: string, rawValue: string): string {
  return FILTER_OPTIONS.some((option) => option.value === rawValue) ? rawValue : "all";
}

const STATUS_CHANGE_MESSAGES: Record<ContactMessageStatus, string> = {
  new: "Marked as new.",
  read: "Marked as read.",
  archived: "Archived the message.",
};

export function ContactMessageScreen() {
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
  } = useFilterQueryParameters({
    defaultValues: DEFAULT_FILTER_VALUES,
    normalizeValue: normalizeFilterValue,
  });
  const statusFilter = appliedValues.status as ContactMessageStatus | "all";
  const [busyMessageId, setBusyMessageId] = useState<string | null>(null);
  const { data, isPending, isError, error, refetch } = useContactMessageList({
    status: statusFilter,
    page,
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / MESSAGES_PAGE_SIZE)) : 1;

  const isPageMissing = data !== undefined && page > totalPages;

  useEffect(() => {
    // After the last message of the last page leaves this filter, step back to a page that exists.
    if (isPageMissing) {
      goToPage(totalPages, { shouldReplaceHistory: true });
    }
    // The address is only corrected when the list shows it is wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPageMissing]);

  const changeStatus = async (message: ContactMessage, status: ContactMessageStatus) => {
    setBusyMessageId(message.id);
    try {
      await updateContactMessageStatus(message.id, status);
      await queryClient.invalidateQueries({ queryKey: MESSAGES_QUERY_KEY });
      toast.success(STATUS_CHANGE_MESSAGES[status]);
    } catch (changeError) {
      toast.error(
        changeError instanceof ApiError
          ? changeError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusyMessageId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl uppercase">Messages</h1>
        {data && data.newCount > 0 ? (
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
            {data.newCount} new
          </span>
        ) : null}
      </div>

      <FilterPanel
        title="Filters"
        appliedFilterCount={countChosenFilters(appliedValues, DEFAULT_FILTER_VALUES)}
        hasPendingChanges={hasPendingChanges}
        onApply={applyDraft}
        onClear={resetDraft}
      >
        <ComboboxField
          label="Status"
          options={FILTER_OPTIONS}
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
          describeFilter: (_filterName, value) =>
            `Status: ${FILTER_OPTIONS.find((option) => option.value === value)?.label ?? value}`,
          onRemove: resetDraftValue,
        })}
      />

      {isPending ? (
        <MessageListSkeleton label="Loading messages…" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the messages."}
          onRetry={() => void refetch()}
        />
      ) : data.messages.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          message={
            statusFilter === "all"
              ? "No messages yet. When someone writes through the Contact page, it shows up here."
              : "No messages with this status."
          }
        />
      ) : (
        <ul className="screen-enter flex flex-col gap-3">
          {data.messages.map((message) => (
            <ContactMessageItem
              key={message.id}
              message={message}
              isBusy={busyMessageId !== null}
              onChangeStatus={changeStatus}
            />
          ))}
        </ul>
      )}

      {data ? (
        <PaginationControls page={page} totalPages={totalPages} onPageChange={goToPage} />
      ) : null}
    </div>
  );
}
