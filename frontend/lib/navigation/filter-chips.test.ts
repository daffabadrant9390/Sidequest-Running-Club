import { buildFilterChips, countChosenFilters } from "./filter-chips";

const DEFAULTS = { status: "all", search: "" };

describe("countChosenFilters", () => {
  it("counts only the filters that differ from their default", () => {
    expect(countChosenFilters({ status: "all", search: "" }, DEFAULTS)).toBe(0);
    expect(countChosenFilters({ status: "draft", search: "" }, DEFAULTS)).toBe(1);
    expect(countChosenFilters({ status: "draft", search: "Dina" }, DEFAULTS)).toBe(2);
  });
});

describe("buildFilterChips", () => {
  it("makes a chip per chosen filter that removes just that filter", () => {
    const onRemove = jest.fn();
    const chips = buildFilterChips({
      appliedValues: { status: "draft", search: "" },
      draftValues: { status: "draft", search: "" },
      defaultValues: DEFAULTS,
      describeFilter: (filterName, value) => `${filterName}: ${value}`,
      onRemove,
    });

    expect(chips).toHaveLength(1);
    expect(chips[0]).toMatchObject({
      id: "status",
      label: "status: draft",
      isChangePending: false,
    });
    chips[0]?.onRemove();
    expect(onRemove).toHaveBeenCalledWith("status");
  });

  it("makes no chips when nothing is chosen", () => {
    expect(
      buildFilterChips({
        appliedValues: DEFAULTS,
        draftValues: DEFAULTS,
        defaultValues: DEFAULTS,
        describeFilter: () => "",
        onRemove: jest.fn(),
      }),
    ).toEqual([]);
  });

  it("shows the applied value and marks a chip whose change is not applied yet", () => {
    const chips = buildFilterChips({
      appliedValues: { status: "draft", search: "" },
      draftValues: { status: "all", search: "Dina" },
      defaultValues: DEFAULTS,
      describeFilter: (filterName, value) => `${filterName}: ${value}`,
      onRemove: jest.fn(),
    });

    // A filter only typed in the inputs has no chip yet, and a removed one keeps its chip until Apply.
    expect(chips).toEqual([
      expect.objectContaining({ id: "status", label: "status: draft", isChangePending: true }),
    ]);
  });
});
