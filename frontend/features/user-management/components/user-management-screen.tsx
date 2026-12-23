"use client";

import { Plus, Users } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { TextField } from "@/components/ui/text-field";
import { PersonRowListSkeleton } from "@/components/ui/skeleton-patterns";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { useCurrentUser } from "@/features/authentication/hooks/use-current-user";
import { ApiError } from "@/lib/api/api-error";
import { ComboboxField } from "@/components/ui/combobox-field";
import { FilterPanel } from "@/components/ui/filter-panel";
import { SelectedFilterChips } from "@/components/ui/selected-filter-chips";
import { buildFilterChips, countChosenFilters } from "@/lib/navigation/filter-chips";
import { useFilterQueryParameters } from "@/lib/navigation/use-filter-query-parameters";

import { USERS_PAGE_SIZE } from "../api/user-management-api";
import type { UserRole } from "../api/user-management-schemas";
import { useUserList } from "../hooks/use-user-list";
import { useUserDialogStore } from "../store/user-dialog-store";
import { UserDialogs } from "./user-dialogs";
import { UserListItem } from "./user-list-item";

const ROLE_FILTER_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
] as const;

const DEFAULT_FILTER_VALUES = { search: "", role: "all" };

function normalizeFilterValue(filterName: string, rawValue: string): string {
  if (filterName === "search") {
    return rawValue.slice(0, 100);
  }
  return ROLE_FILTER_OPTIONS.some((option) => option.value === rawValue) ? rawValue : "all";
}

export function UserManagementScreen() {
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
  const roleFilter = appliedValues.role as UserRole | "all";

  const { data: currentUser } = useCurrentUser();
  const { data, isPending, isError, error, refetch } = useUserList({
    search: appliedValues.search,
    role: roleFilter,
    page,
  });
  const { openCreateDialog, openEditDialog, openResetPasswordDialog, openDeleteDialog } =
    useUserDialogStore();

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / USERS_PAGE_SIZE)) : 1;
  const isFiltering = countChosenFilters(appliedValues, DEFAULT_FILTER_VALUES) > 0;

  const isPageMissing = data !== undefined && page > totalPages;

  useEffect(() => {
    // After removing the last person on the last page, step back to a page that still exists.
    if (isPageMissing) {
      goToPage(totalPages, { shouldReplaceHistory: true });
    }
    // The address is only corrected when the list shows it is wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPageMissing]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl uppercase">User management</h1>
        <Button onClick={openCreateDialog}>
          <Plus aria-hidden="true" className="size-5" />
          Add person
        </Button>
      </div>

      <FilterPanel
        title="Filters"
        appliedFilterCount={countChosenFilters(appliedValues, DEFAULT_FILTER_VALUES)}
        hasPendingChanges={hasPendingChanges}
        onApply={applyDraft}
        onClear={resetDraft}
      >
        <TextField
          label="Search people"
          type="search"
          placeholder="Name or email"
          autoComplete="off"
          value={draftValues.search}
          onChange={(event) => changeDraftValue("search", event.target.value)}
        />
        <ComboboxField
          label="Role"
          options={ROLE_FILTER_OPTIONS}
          value={draftValues.role}
          searchPlaceholder="Search…"
          onValueChange={(newValue) => changeDraftValue("role", newValue)}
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
              : `Role: ${ROLE_FILTER_OPTIONS.find((option) => option.value === value)?.label ?? value}`,
          onRemove: resetDraftValue,
        })}
      />

      {isPending ? (
        <PersonRowListSkeleton label="Loading people…" />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : "We could not load the people."}
          onRetry={() => void refetch()}
        />
      ) : data.users.length === 0 ? (
        <EmptyState
          icon={Users}
          message={isFiltering ? "No one matches your search." : "No one has been added yet."}
        />
      ) : (
        <ul className="screen-enter flex flex-col gap-3">
          {data.users.map((user) => (
            <UserListItem
              key={user.id}
              user={user}
              isCurrentUser={user.id === currentUser?.id}
              onEdit={openEditDialog}
              onResetPassword={openResetPasswordDialog}
              onDelete={openDeleteDialog}
            />
          ))}
        </ul>
      )}

      {data ? (
        <PaginationControls page={page} totalPages={totalPages} onPageChange={goToPage} />
      ) : null}

      <UserDialogs />
    </div>
  );
}
