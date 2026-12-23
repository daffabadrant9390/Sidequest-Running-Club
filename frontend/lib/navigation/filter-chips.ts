type FilterValues = Record<string, string>;

interface FilterChip {
  id: string;
  label: string;
  /** The filter was changed or removed in the inputs, but the change is not applied yet. */
  isChangePending: boolean;
  onRemove: () => void;
}

/** How many filters differ from their default value. */
export function countChosenFilters(values: FilterValues, defaultValues: FilterValues): number {
  return Object.keys(defaultValues).filter(
    (filterName) => values[filterName] !== defaultValues[filterName],
  ).length;
}

interface BuildFilterChipsOptions<TValues extends FilterValues> {
  /** The values the list on screen was loaded with. The chips show these. */
  appliedValues: TValues;
  /** The values in the inputs, which may not be applied yet. */
  draftValues: TValues;
  defaultValues: TValues;
  /** The words of a chip, such as "Status: Draft". Return the whole label. */
  describeFilter: (filterName: keyof TValues & string, value: string) => string;
  onRemove: (filterName: keyof TValues & string) => void;
}

/** One chip for every applied filter that is not at its default value. */
export function buildFilterChips<TValues extends FilterValues>({
  appliedValues,
  draftValues,
  defaultValues,
  describeFilter,
  onRemove,
}: BuildFilterChipsOptions<TValues>): FilterChip[] {
  return (Object.keys(defaultValues) as Array<keyof TValues & string>)
    .filter((filterName) => appliedValues[filterName] !== defaultValues[filterName])
    .map((filterName) => ({
      id: filterName,
      label: describeFilter(filterName, appliedValues[filterName]),
      isChangePending: draftValues[filterName] !== appliedValues[filterName],
      onRemove: () => onRemove(filterName),
    }));
}
