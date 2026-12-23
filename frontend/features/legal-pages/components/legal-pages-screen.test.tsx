import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { DragEndEvent } from "@dnd-kit/core";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import {
  createLegalSection,
  deleteLegalSection,
  getLegalPage,
  reorderLegalSections,
  saveLegalPageDetails,
  updateLegalSection,
} from "../api/legal-page-api";
import { buildLegalPage, buildLegalSection } from "../test-support/build-legal-page";
import { LegalPagesScreen } from "./legal-pages-screen";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/legal-page-api");
jest.mock("@/components/ui/rich-text-editor", () => ({
  RichTextEditor: ({
    label,
    value,
    onChange,
    errorMessage,
  }: {
    label: string;
    value: string;
    onChange: (html: string) => void;
    errorMessage?: string;
  }) => (
    <div>
      <label>
        {label}
        <textarea value={value} onChange={(event) => onChange(event.target.value)} />
      </label>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </div>
  ),
}));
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

const getMock = jest.mocked(getLegalPage);
const saveDetailsMock = jest.mocked(saveLegalPageDetails);
const createMock = jest.mocked(createLegalSection);
const updateMock = jest.mocked(updateLegalSection);
const deleteMock = jest.mocked(deleteLegalSection);
const reorderMock = jest.mocked(reorderLegalSections);

const FIRST = buildLegalSection({ id: "a1", slug: "first", title: "First section" });
const SECOND = buildLegalSection({ id: "a2", slug: "second", title: "Second section" });

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LegalPagesScreen />
    </QueryClientProvider>,
  );
}

function dragEvent(activeId: string, overId: string | null): DragEndEvent {
  return {
    active: { id: activeId },
    over: overId === null ? null : { id: overId },
  } as unknown as DragEndEvent;
}

beforeEach(() => {
  jest.clearAllMocks();
  getMock.mockResolvedValue(buildLegalPage({}, [FIRST, SECOND]));
});

describe("LegalPagesScreen", () => {
  it("shows the page details and the numbered sections", async () => {
    renderScreen();
    expect(await screen.findByText("First section")).toBeInTheDocument();
    expect(screen.getByText("Second section")).toBeInTheDocument();
    expect(screen.getByText("Live on the website")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue("Privacy Policy");
    expect(getMock).toHaveBeenCalledWith("privacy-policy");
  });

  it("opens the Terms tab", async () => {
    const user = userEvent.setup();
    renderScreen();
    await screen.findByText("First section");
    getMock.mockResolvedValue(
      buildLegalPage(
        { kind: "terms-and-conditions", title: "Terms and Conditions", published: false },
        [],
      ),
    );
    await user.click(screen.getByRole("tab", { name: "Terms and Conditions" }));
    expect(await screen.findByText("No sections yet.")).toBeInTheDocument();
    expect(screen.getByText("Shows “ready soon” to visitors")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    const user = userEvent.setup();
    getMock.mockRejectedValueOnce(new ApiError(500, "X", "Backend down"));
    renderScreen();
    expect(await screen.findByText("Backend down")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again|retry/i }));
    expect(await screen.findByText("First section")).toBeInTheDocument();
  });

  it("shows a generic error for an unknown failure", async () => {
    getMock.mockRejectedValueOnce(new Error("x"));
    renderScreen();
    expect(await screen.findByText("We could not load this page.")).toBeInTheDocument();
  });

  it("saves the page details", async () => {
    const user = userEvent.setup();
    saveDetailsMock.mockResolvedValue(buildLegalPage({ title: "Privacy" }).page);
    renderScreen();
    const titleInput = await screen.findByRole("textbox", { name: "Title" });
    expect(screen.getByRole("button", { name: "Save details" })).toBeDisabled();
    await user.clear(titleInput);
    await user.type(titleInput, "Privacy");
    await user.clear(screen.getByRole("textbox", { name: "Short description" }));
    await user.click(screen.getByRole("button", { name: "Save details" }));
    await waitFor(() =>
      expect(saveDetailsMock).toHaveBeenCalledWith("privacy-policy", {
        title: "Privacy",
        description: null,
        published: true,
      }),
    );
    expect(toast.success).toHaveBeenCalled();
  });

  it("explains a failed save and an empty title", async () => {
    const user = userEvent.setup();
    saveDetailsMock.mockRejectedValueOnce(new ApiError(422, "X", "Nope"));
    renderScreen();
    const titleInput = await screen.findByRole("textbox", { name: "Title" });
    await user.type(titleInput, "!");
    await user.click(screen.getByRole("button", { name: "Save details" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nope"));
    saveDetailsMock.mockRejectedValueOnce(new Error("x"));
    await user.click(screen.getByRole("button", { name: "Save details" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
    await user.clear(titleInput);
    await user.click(screen.getByRole("button", { name: "Save details" }));
    expect(await screen.findByText("Enter a title.")).toBeInTheDocument();
  });

  it("warns when publishing a page without sections", async () => {
    const user = userEvent.setup();
    getMock.mockResolvedValue(buildLegalPage({ published: false }, []));
    renderScreen();
    await user.click(await screen.findByRole("checkbox", { name: /published/i }));
    expect(screen.getByRole("status")).toHaveTextContent("no sections yet");
  });

  it("adds a section", async () => {
    const user = userEvent.setup();
    createMock.mockResolvedValue(buildLegalSection());
    renderScreen();
    await screen.findByText("First section");
    await user.click(screen.getAllByRole("button", { name: "Add section" })[0]!);
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Save section" }));
    expect(await within(dialog).findByText("Enter a title.")).toBeInTheDocument();
    expect(within(dialog).getByText("Write the text of this section.")).toBeInTheDocument();
    await user.type(within(dialog).getByRole("textbox", { name: "Title" }), "Cookies");
    await user.type(within(dialog).getByRole("textbox", { name: "Slug (optional)" }), "cookies");
    await user.type(within(dialog).getByRole("textbox", { name: "Text" }), "<p>Hi</p>");
    await user.click(within(dialog).getByRole("button", { name: "Save section" }));
    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith("privacy-policy", {
        title: "Cookies",
        bodyHtml: "<p>Hi</p>",
        slug: "cookies",
      }),
    );
    expect(toast.success).toHaveBeenCalledWith("Added the section.");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("adds a section without a slug and reports a failure", async () => {
    const user = userEvent.setup();
    createMock.mockRejectedValueOnce(new ApiError(409, "X", "Slug taken"));
    renderScreen();
    await screen.findByText("First section");
    await user.click(screen.getAllByRole("button", { name: "Add section" })[0]!);
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByRole("textbox", { name: "Title" }), "Cookies");
    await user.type(within(dialog).getByRole("textbox", { name: "Text" }), "<p>Hi</p>");
    await user.click(within(dialog).getByRole("button", { name: "Save section" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Slug taken"));
    expect(createMock).toHaveBeenCalledWith("privacy-policy", {
      title: "Cookies",
      bodyHtml: "<p>Hi</p>",
    });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("edits a section", async () => {
    const user = userEvent.setup();
    updateMock.mockResolvedValue(FIRST);
    renderScreen();
    await user.click(await screen.findByRole("button", { name: "Edit First section" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("textbox", { name: "Title" })).toHaveValue("First section");
    await user.type(within(dialog).getByRole("textbox", { name: "Title" }), "!");
    await user.click(within(dialog).getByRole("button", { name: "Save section" }));
    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith("privacy-policy", "a1", {
        title: "First section!",
        bodyHtml: FIRST.bodyHtml,
        slug: "first",
      }),
    );
    expect(toast.success).toHaveBeenCalledWith("Saved the section.");
  });

  it("deletes a section after confirming", async () => {
    const user = userEvent.setup();
    deleteMock.mockResolvedValueOnce();
    renderScreen();
    await user.click(await screen.findByRole("button", { name: "Delete First section" }));
    await user.click(screen.getByRole("button", { name: "Delete section" }));
    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("privacy-policy", "a1"));
    expect(toast.success).toHaveBeenCalledWith("Deleted the section.");
  });

  it("explains a failed delete", async () => {
    const user = userEvent.setup();
    deleteMock.mockRejectedValueOnce(new ApiError(404, "X", "Gone"));
    renderScreen();
    await user.click(await screen.findByRole("button", { name: "Delete First section" }));
    await user.click(screen.getByRole("button", { name: "Delete section" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Gone"));
    deleteMock.mockRejectedValueOnce(new Error("x"));
    await user.click(screen.getByRole("button", { name: "Delete section" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("sorts sections and saves only when the order changed", async () => {
    const user = userEvent.setup();
    reorderMock.mockResolvedValue([SECOND, FIRST]);
    renderScreen();
    await user.click(await screen.findByRole("button", { name: "Sort sections" }));
    const dialog = screen.getByRole("dialog");
    const saveButton = within(dialog).getByRole("button", { name: "Save order" });
    expect(saveButton).toBeDisabled();
    act(() => reportDragEnd(dragEvent("a1", "a1")));
    act(() => reportDragEnd(dragEvent("a1", null)));
    expect(saveButton).toBeDisabled();
    act(() => reportDragEnd(dragEvent("a1", "a2")));
    await waitFor(() => expect(saveButton).toBeEnabled());
    await user.click(saveButton);
    await waitFor(() => expect(reorderMock).toHaveBeenCalledWith("privacy-policy", ["a2", "a1"]));
    expect(toast.success).toHaveBeenCalledWith("Saved the new order.");
  });

  it("explains a failed sort save", async () => {
    const user = userEvent.setup();
    reorderMock.mockRejectedValueOnce(new ApiError(422, "X", "Bad order"));
    renderScreen();
    await user.click(await screen.findByRole("button", { name: "Sort sections" }));
    act(() => reportDragEnd(dragEvent("a1", "a2")));
    await user.click(screen.getByRole("button", { name: "Save order" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Bad order"));
    reorderMock.mockRejectedValueOnce(new Error("x"));
    await user.click(screen.getByRole("button", { name: "Save order" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
  });

  it("cannot sort fewer than two sections", async () => {
    getMock.mockResolvedValue(buildLegalPage({}, [FIRST]));
    renderScreen();
    await screen.findByText("First section");
    expect(screen.getByRole("button", { name: "Sort sections" })).toBeDisabled();
  });
});
