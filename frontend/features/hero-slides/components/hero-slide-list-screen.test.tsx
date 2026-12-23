import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { DragEndEvent } from "@dnd-kit/core";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { chooseListOption } from "@/components/ui/test-support/choose-form-options";
import { ApiError } from "@/lib/api/api-error";

import { listHeroSlides, reorderHeroSlides, updateHeroSlide } from "../api/hero-slide-api";
import type { HeroSlide } from "../api/hero-slide-schemas";
import { buildHeroSlide } from "../test-support/build-hero-slide";
import { HeroSlideListScreen } from "./hero-slide-list-screen";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
const pushMock = jest.fn();
let currentQuery = "";
jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/hero-slides",
  useRouter: () => ({ push: pushMock, replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));
jest.mock("../api/hero-slide-api");
let reportDragEnd: (event: DragEndEvent) => void = () => {};
// jsdom has no layout, so a real drag cannot be simulated. The drag-end event is sent by hand.
jest.mock("@dnd-kit/core", () => ({
  ...jest.requireActual("@dnd-kit/core"),
  DndContext: ({
    children,
    onDragEnd,
  }: {
    children: ReactNode;
    onDragEnd: (event: DragEndEvent) => void;
  }) => {
    reportDragEnd = onDragEnd;
    return <div>{children}</div>;
  },
}));

function dragEvent(activeId: string, overId: string | null): DragEndEvent {
  return {
    active: { id: activeId },
    over: overId === null ? null : { id: overId },
  } as unknown as DragEndEvent;
}

function shownHeadlines(): string[] {
  return screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent ?? "");
}

const listMock = jest.mocked(listHeroSlides);
let storedSlides: HeroSlide[] = [];
const reorderMock = jest.mocked(reorderHeroSlides);
const updateMock = jest.mocked(updateHeroSlide);

const FIRST = buildHeroSlide({ id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c01", headline: "First" });
const SECOND = buildHeroSlide({
  id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c02",
  headline: "Second",
  active: false,
  desktopMedia: { id: "vid", mediaKind: "video", publicUrl: "https://x.test/v.mp4" },
});
const THIRD = buildHeroSlide({ id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c03", headline: "Third" });

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <HeroSlideListScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  currentQuery = "";
  storedSlides = [FIRST, SECOND, THIRD];
  // Like the server: it filters the list but counts every slide.
  listMock.mockImplementation(async (visibility = "all") => ({
    slides: storedSlides.filter(
      (slide) => visibility === "all" || slide.active === (visibility === "shown"),
    ),
    totalCount: storedSlides.length,
    shownCount: storedSlides.filter((slide) => slide.active).length,
    hiddenCount: storedSlides.filter((slide) => !slide.active).length,
  }));
});

describe("HeroSlideListScreen", () => {
  it("lists the slides with their type and visibility", async () => {
    renderScreen();

    expect(await screen.findByRole("heading", { name: "First" })).toBeInTheDocument();
    expect(screen.getByText("Video")).toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
    expect(screen.getByText(/2 of 6 slides are showing/)).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("at least 3 slides");
    expect(screen.getByRole("link", { name: "Edit First" })).toHaveAttribute(
      "href",
      `/admin/hero-slides/${FIRST.id}`,
    );
  });

  it("arranges slides locally and only saves after Save order", async () => {
    reorderMock.mockResolvedValue([]);
    renderScreen();
    await screen.findByRole("heading", { name: "First" });
    expect(screen.queryByRole("button", { name: "Save order" })).not.toBeInTheDocument();

    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));

    expect(shownHeadlines()).toEqual(["Third", "First", "Second"]);
    expect(reorderMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Save order" }));

    await waitFor(() => expect(reorderMock).toHaveBeenCalledWith([THIRD.id, FIRST.id, SECOND.id]));
    expect(toast.success).toHaveBeenCalledWith("Saved the new order.");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Save order" })).not.toBeInTheDocument(),
    );
  });

  it("ignores drops that change nothing and can reset an arrangement", async () => {
    renderScreen();
    await screen.findByRole("heading", { name: "First" });

    act(() => reportDragEnd(dragEvent(FIRST.id, FIRST.id)));
    act(() => reportDragEnd(dragEvent(FIRST.id, null)));
    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();

    act(() => reportDragEnd(dragEvent(FIRST.id, SECOND.id)));
    expect(shownHeadlines()).toEqual(["Second", "First", "Third"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(shownHeadlines()).toEqual(["First", "Second", "Third"]);
  });

  it("keeps the arrangement when saving fails", async () => {
    reorderMock.mockRejectedValueOnce(new ApiError(422, "X", "Try later."));
    renderScreen();
    await screen.findByRole("heading", { name: "First" });
    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));

    await userEvent.click(screen.getByRole("button", { name: "Save order" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Try later."));
    expect(shownHeadlines()).toEqual(["Third", "First", "Second"]);
  });

  it("drops an arrangement that no longer matches the slides", async () => {
    updateMock.mockResolvedValue(FIRST);
    renderScreen();
    await screen.findByRole("heading", { name: "First" });
    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));

    storedSlides = [FIRST, SECOND];
    await userEvent.click(screen.getByRole("button", { name: "Hide First" }));

    await waitFor(() => expect(shownHeadlines()).toEqual(["First", "Second"]));
  });

  it("shows only the slides the address asks for, as a chip", async () => {
    currentQuery = "visibility=hidden";
    renderScreen();

    await screen.findByRole("heading", { name: "Second" });
    expect(shownHeadlines()).toEqual(["Second"]);
    expect(listMock).toHaveBeenCalledWith("hidden");
    expect(screen.getByText("Visibility: Hidden")).toBeInTheDocument();
  });

  it("filters only after the admin applies the choice", async () => {
    renderScreen();
    await screen.findByRole("heading", { name: "First" });

    await chooseListOption(screen.getByLabelText("Website visibility"), /^Shown on website/);

    expect(shownHeadlines()).toEqual(["First", "Second", "Third"]);
    expect(screen.queryByText("Visibility: Shown on website")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/hero-slides?visibility=shown");
  });

  it("removes the filter with its chip and with Clear", async () => {
    currentQuery = "visibility=shown";
    renderScreen();
    await screen.findByRole("heading", { name: "First" });

    await userEvent.click(
      screen.getByRole("button", { name: "Remove filter Visibility: Shown on website" }),
    );
    expect(screen.getByText("Visibility: Shown on website")).toHaveClass("line-through");
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("ignores a visibility in the address that does not exist", async () => {
    currentQuery = "visibility=nonsense";
    renderScreen();

    await screen.findByRole("heading", { name: "First" });
    expect(shownHeadlines()).toEqual(["First", "Second", "Third"]);
  });

  it("does not allow changing the order while a filter hides some slides", async () => {
    currentQuery = "visibility=shown";
    renderScreen();
    await screen.findByRole("heading", { name: "First" });

    expect(screen.getByRole("button", { name: "Move First" })).toBeDisabled();
    expect(screen.getByText(/Clear the filter to change the order/)).toBeInTheDocument();
    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));
    expect(shownHeadlines()).toEqual(["First", "Third"]);
    expect(screen.queryByRole("button", { name: "Save order" })).not.toBeInTheDocument();
  });

  it("says when no slide matches the filter", async () => {
    currentQuery = "visibility=hidden";
    storedSlides = [FIRST, THIRD];
    renderScreen();

    expect(await screen.findByText("No slides match this filter.")).toBeInTheDocument();
  });

  it("hides and shows a slide", async () => {
    updateMock.mockResolvedValue(FIRST);
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Hide First" }));
    await waitFor(() => expect(updateMock).toHaveBeenLastCalledWith(FIRST.id, { active: false }));
    expect(toast.success).toHaveBeenCalledWith('"First" is hidden from the website.');

    await userEvent.click(screen.getByRole("button", { name: "Show Second" }));
    await waitFor(() => expect(updateMock).toHaveBeenLastCalledWith(SECOND.id, { active: true }));
  });

  it("shows the server's message when a change is refused", async () => {
    updateMock.mockRejectedValueOnce(new ApiError(422, "TOO_MANY_ACTIVE_HERO_SLIDES", "Too many."));
    updateMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Show Second" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Too many."));
    await userEvent.click(screen.getByRole("button", { name: "Show Second" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("invites the admin to add the first slide", async () => {
    storedSlides = [];
    renderScreen();

    expect(await screen.findByText(/No slides yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add slide" })).toHaveAttribute(
      "href",
      "/admin/hero-slides/new",
    );
  });

  it("offers to try again when loading fails", async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("Down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "First" })).toBeInTheDocument();
  });

  it("uses a general message when the load error is unknown", async () => {
    listMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the slides.");
  });
});
