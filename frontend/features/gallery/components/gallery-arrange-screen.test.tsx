import type { DragEndEvent } from "@dnd-kit/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { listEveryGalleryItem, saveGalleryOrder } from "../api/gallery-api";
import { buildGalleryItem } from "../test-support/build-gallery-item";
import { GalleryArrangeScreen } from "./gallery-arrange-screen";

const pushMock = jest.fn();
let reportDragEnd: (event: DragEndEvent) => void = () => {};

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: pushMock }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/gallery-api");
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

const listMock = jest.mocked(listEveryGalleryItem);
const saveMock = jest.mocked(saveGalleryOrder);

const FIRST = buildGalleryItem({ id: "a0000000-0000-4000-8000-000000000001", caption: "First" });
const SECOND = buildGalleryItem({
  id: "a0000000-0000-4000-8000-000000000002",
  caption: null,
  tag: "Shoot",
  media: { id: "v", mediaKind: "video", publicUrl: "https://x.test/v.mp4" },
});
const THIRD = buildGalleryItem({
  id: "a0000000-0000-4000-8000-000000000003",
  caption: "Third",
  media: null,
});

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <GalleryArrangeScreen />
    </QueryClientProvider>,
  );
}

function dragEvent(activeId: string, overId: string | null): DragEndEvent {
  return {
    active: { id: activeId },
    over: overId === null ? null : { id: overId },
  } as unknown as DragEndEvent;
}

function listedLabels(): string[] {
  return screen.getAllByRole("listitem").map((tile) => tile.textContent ?? "");
}

beforeEach(() => {
  jest.clearAllMocks();
  listMock.mockResolvedValue([FIRST, SECOND, THIRD]);
});

describe("GalleryArrangeScreen", () => {
  it("shows every item in its current order and starts with nothing to save", async () => {
    renderScreen();

    expect(await screen.findByRole("button", { name: "Move First" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move Shoot" })).toBeInTheDocument();
    expect(screen.getByText("Video")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save order" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
    expect(screen.getByRole("link", { name: /Back to gallery/ })).toHaveAttribute(
      "href",
      "/admin/gallery",
    );
  });

  it("moves an item locally without calling the API, then saves on request", async () => {
    saveMock.mockResolvedValue();
    renderScreen();
    await screen.findByRole("button", { name: "Move First" });

    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));

    expect(listedLabels()[0]).toContain("Third");
    expect(saveMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Save order" }));

    await waitFor(() => expect(saveMock).toHaveBeenCalledWith([THIRD.id, FIRST.id, SECOND.id]));
    expect(toast.success).toHaveBeenCalledWith("Saved the new order.");
    expect(pushMock).toHaveBeenCalledWith("/admin/gallery");
  });

  it("can move more than once and ignores drops that change nothing", async () => {
    renderScreen();
    await screen.findByRole("button", { name: "Move First" });

    act(() => reportDragEnd(dragEvent(FIRST.id, FIRST.id)));
    act(() => reportDragEnd(dragEvent(FIRST.id, null)));
    expect(screen.getByRole("button", { name: "Save order" })).toBeDisabled();

    act(() => reportDragEnd(dragEvent(FIRST.id, SECOND.id)));
    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));
    expect(screen.getByRole("button", { name: "Save order" })).toBeEnabled();
  });

  it("resets to the saved order", async () => {
    renderScreen();
    await screen.findByRole("button", { name: "Move First" });
    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));

    await userEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(listedLabels()[0]).toContain("First");
    expect(screen.getByRole("button", { name: "Save order" })).toBeDisabled();
  });

  it("treats moving an item back to where it was as no change", async () => {
    renderScreen();
    await screen.findByRole("button", { name: "Move First" });

    act(() => reportDragEnd(dragEvent(FIRST.id, SECOND.id)));
    act(() => reportDragEnd(dragEvent(FIRST.id, SECOND.id)));

    expect(screen.getByRole("button", { name: "Save order" })).toBeDisabled();
  });

  it("keeps the arrangement and reports a failed save", async () => {
    saveMock.mockRejectedValueOnce(new ApiError(422, "X", "The gallery changed."));
    saveMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();
    await screen.findByRole("button", { name: "Move First" });
    act(() => reportDragEnd(dragEvent(THIRD.id, FIRST.id)));

    await userEvent.click(screen.getByRole("button", { name: "Save order" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("The gallery changed."));
    expect(pushMock).not.toHaveBeenCalled();
    expect(listedLabels()[0]).toContain("Third");

    await userEvent.click(screen.getByRole("button", { name: "Save order" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("explains an empty gallery", async () => {
    listMock.mockResolvedValue([]);
    renderScreen();

    expect(await screen.findByText(/nothing to arrange/)).toBeInTheDocument();
  });

  it("offers to try again when loading fails", async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("Down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Move First" })).toBeInTheDocument();
  });

  it("uses a general message when the load error is unknown", async () => {
    listMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the gallery.");
  });
});
