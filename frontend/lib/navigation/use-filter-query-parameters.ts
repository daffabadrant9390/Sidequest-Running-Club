"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

type FilterValues = Record<string, string>;

interface UseFilterQueryParametersOptions<TValues extends FilterValues> {
  /** The value of every filter when nothing is chosen. A default value never appears in the URL. */
  defaultValues: TValues;
  /** Turns a value found in the URL into one that is allowed, so a typed-in address cannot break the list. */
  normalizeValue?: (filterName: keyof TValues & string, rawValue: string) => string;
}

function parsePageNumber(rawPage: string | null): number {
  const parsedPage = Number.parseInt(rawPage ?? "", 10);
  return Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
}

/**
 * Keeps the filters of a list in the address of the page, such as ?tag=Shoot&visibility=hidden&page=2.
 * The inputs work on a draft. The address and the list only change when `applyDraft` is called.
 */
export function useFilterQueryParameters<TValues extends FilterValues>({
  defaultValues,
  normalizeValue,
}: UseFilterQueryParametersOptions<TValues>) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const filterNames = Object.keys(defaultValues) as Array<keyof TValues & string>;
  const appliedValues = Object.fromEntries(
    filterNames.map((filterName) => {
      const rawValue = searchParams.get(filterName);
      const normalizedValue =
        rawValue === null ? null : (normalizeValue?.(filterName, rawValue) ?? rawValue);
      return [filterName, normalizedValue ?? defaultValues[filterName]];
    }),
  ) as TValues;
  const page = parsePageNumber(searchParams.get("page"));

  const [draftValues, setDraftValues] = useState<TValues>(appliedValues);
  // When the address changes (apply, back button, a link), the inputs show the new filters.
  const appliedKey = JSON.stringify(appliedValues);
  const [syncedKey, setSyncedKey] = useState(appliedKey);
  if (syncedKey !== appliedKey) {
    setSyncedKey(appliedKey);
    setDraftValues(appliedValues);
  }

  const buildHref = (values: TValues, targetPage: number): string => {
    // Other parts of the address, such as ?tab=registrations, stay as they are.
    const queryParameters = new URLSearchParams(searchParams.toString());
    for (const filterName of filterNames) {
      queryParameters.delete(filterName);
    }
    queryParameters.delete("page");
    for (const filterName of filterNames) {
      if (values[filterName] !== defaultValues[filterName]) {
        queryParameters.set(filterName, values[filterName]);
      }
    }
    if (targetPage > 1) {
      queryParameters.set("page", String(targetPage));
    }
    const queryString = queryParameters.toString();
    return queryString === "" ? pathname : `${pathname}?${queryString}`;
  };

  const navigate = (href: string, shouldReplaceHistory: boolean) => {
    if (shouldReplaceHistory) {
      router.replace(href);
    } else {
      router.push(href);
    }
  };

  return {
    appliedValues,
    draftValues,
    page,
    hasPendingChanges: filterNames.some(
      (filterName) => draftValues[filterName] !== appliedValues[filterName],
    ),
    changeDraftValue: (filterName: keyof TValues & string, value: string) =>
      setDraftValues((current) => ({ ...current, [filterName]: value })),
    resetDraftValue: (filterName: keyof TValues & string) =>
      setDraftValues((current) => ({ ...current, [filterName]: defaultValues[filterName] })),
    resetDraft: () => setDraftValues(defaultValues),
    /** Puts the draft in the address, which starts again from page 1. */
    applyDraft: () => navigate(buildHref(draftValues, 1), false),
    goToPage: (targetPage: number, options?: { shouldReplaceHistory?: boolean }) =>
      navigate(buildHref(appliedValues, targetPage), options?.shouldReplaceHistory ?? false),
    /** Changes the applied filters without adding a history entry, to correct an address. */
    replaceAppliedValues: (values: TValues) => navigate(buildHref(values, 1), true),
  };
}
