import { act, renderHook } from "@testing-library/react";

import { useFilterQueryParameters } from "./use-filter-query-parameters";

const pushMock = jest.fn();
const replaceMock = jest.fn();
let currentQuery = "";

jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/gallery",
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));

const DEFAULT_VALUES = { tag: "", visibility: "all" };

function renderFilters() {
  return renderHook(() =>
    useFilterQueryParameters({
      defaultValues: DEFAULT_VALUES,
      normalizeValue: (filterName, rawValue) =>
        filterName === "visibility" && rawValue === "nonsense" ? "all" : rawValue,
    }),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  currentQuery = "";
});

describe("useFilterQueryParameters", () => {
  it("starts from the defaults when the address has no filters", () => {
    const { result } = renderFilters();

    expect(result.current.appliedValues).toEqual(DEFAULT_VALUES);
    expect(result.current.draftValues).toEqual(DEFAULT_VALUES);
    expect(result.current.page).toBe(1);
    expect(result.current.hasPendingChanges).toBe(false);
  });

  it("reads the filters and the page from the address and repairs a wrong value", () => {
    currentQuery = "tag=Shoot&visibility=nonsense&page=3";
    const { result } = renderFilters();

    expect(result.current.appliedValues).toEqual({ tag: "Shoot", visibility: "all" });
    expect(result.current.draftValues).toEqual({ tag: "Shoot", visibility: "all" });
    expect(result.current.page).toBe(3);
  });

  it("keeps other parts of the address when the filters change", () => {
    currentQuery = "tab=registrations&tag=Old&page=3";
    const { result } = renderFilters();

    act(() => result.current.changeDraftValue("tag", "Shoot"));
    act(() => result.current.applyDraft());

    expect(pushMock).toHaveBeenCalledWith("/admin/gallery?tab=registrations&tag=Shoot");
  });

  it("treats a page that is not a positive number as page 1", () => {
    currentQuery = "page=-4";
    expect(renderFilters().result.current.page).toBe(1);
    currentQuery = "page=abc";
    expect(renderFilters().result.current.page).toBe(1);
  });

  it("changes only the draft until the filters are applied", () => {
    const { result } = renderFilters();

    act(() => result.current.changeDraftValue("tag", "Shoot"));

    expect(result.current.draftValues.tag).toBe("Shoot");
    expect(result.current.appliedValues.tag).toBe("");
    expect(result.current.hasPendingChanges).toBe(true);
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("puts the draft in the address and leaves out the default values", () => {
    const { result } = renderFilters();
    act(() => result.current.changeDraftValue("tag", "Long Run"));
    act(() => result.current.changeDraftValue("visibility", "hidden"));

    act(() => result.current.applyDraft());
    expect(pushMock).toHaveBeenLastCalledWith("/admin/gallery?tag=Long+Run&visibility=hidden");

    act(() => result.current.resetDraft());
    act(() => result.current.applyDraft());
    expect(pushMock).toHaveBeenLastCalledWith("/admin/gallery");
  });

  it("can take one value out of the draft", () => {
    currentQuery = "tag=Shoot&visibility=hidden";
    const { result } = renderFilters();

    act(() => result.current.resetDraftValue("tag"));

    expect(result.current.draftValues).toEqual({ tag: "", visibility: "hidden" });
    expect(result.current.hasPendingChanges).toBe(true);
  });

  it("goes to another page with the applied filters, not the draft", () => {
    currentQuery = "tag=Shoot";
    const { result } = renderFilters();
    act(() => result.current.changeDraftValue("tag", "Event"));

    act(() => result.current.goToPage(2));
    expect(pushMock).toHaveBeenLastCalledWith("/admin/gallery?tag=Shoot&page=2");

    act(() => result.current.goToPage(1, { shouldReplaceHistory: true }));
    expect(replaceMock).toHaveBeenLastCalledWith("/admin/gallery?tag=Shoot");
  });

  it("replaces the applied filters without adding a history entry", () => {
    currentQuery = "tag=Gone&page=2";
    const { result } = renderFilters();

    act(() => result.current.replaceAppliedValues({ tag: "", visibility: "all" }));

    expect(replaceMock).toHaveBeenCalledWith("/admin/gallery");
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("shows the new filters in the inputs when the address changes", () => {
    const { result, rerender } = renderFilters();
    act(() => result.current.changeDraftValue("tag", "Typed but not applied"));

    currentQuery = "tag=Shoot";
    rerender();

    expect(result.current.draftValues.tag).toBe("Shoot");
  });
});
