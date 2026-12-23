import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { runAction } from "../api/weekly-runs-api";
import { buildRun } from "../test-support/build-run";
import { RunActionButtons } from "./run-action-buttons";

const pushMock = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: pushMock }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/weekly-runs-api");

const runActionMock = jest.mocked(runAction);

function renderButtons(run = buildRun()) {
  const queryClient = new QueryClient();
  const invalidateQueries = jest.spyOn(queryClient, "invalidateQueries");
  render(
    <QueryClientProvider client={queryClient}>
      <RunActionButtons run={run} />
    </QueryClientProvider>,
  );
  return { invalidateQueries };
}

beforeEach(() => {
  jest.clearAllMocks();
  runActionMock.mockResolvedValue(buildRun());
});

describe("RunActionButtons", () => {
  it("publishes a draft, refreshes the lists and shows a toast", async () => {
    const draft = buildRun({ status: "draft" });
    const { invalidateQueries } = renderButtons(draft);

    await userEvent.click(screen.getByRole("button", { name: "Publish Sunday Long Run" }));

    await waitFor(() => expect(runActionMock).toHaveBeenCalledWith(draft.id, "publish"));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["runs"] });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("is published")),
    );
  });

  it("does not let a draft without a banner be published", () => {
    renderButtons(buildRun({ status: "draft", banner: null }));

    expect(screen.getByRole("button", { name: "Publish Sunday Long Run" })).toBeDisabled();
    expect(screen.getByText("Add a banner to publish this run.")).toBeInTheDocument();
  });

  it("unpublishes a published run", async () => {
    renderButtons();

    await userEvent.click(screen.getByRole("button", { name: "Unpublish Sunday Long Run" }));

    await waitFor(() =>
      expect(runActionMock).toHaveBeenCalledWith(expect.any(String), "unpublish"),
    );
    expect(screen.queryByRole("button", { name: /^Publish/ })).not.toBeInTheDocument();
  });

  it("copies a run and opens the copy", async () => {
    runActionMock.mockResolvedValue(buildRun({ id: "new-copy-id" }));
    renderButtons();

    await userEvent.click(screen.getByRole("button", { name: "Duplicate Sunday Long Run" }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/admin/runs/new-copy-id"));
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("The copy is a draft"));
  });

  it("archives only after the admin confirms", async () => {
    renderButtons();

    await userEvent.click(screen.getByRole("button", { name: "Archive Sunday Long Run" }));
    expect(runActionMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));

    await waitFor(() => expect(runActionMock).toHaveBeenCalledWith(expect.any(String), "archive"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("does not archive when the admin cancels", async () => {
    renderButtons();

    await userEvent.click(screen.getByRole("button", { name: "Archive Sunday Long Run" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(runActionMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("has no publish, unpublish or archive buttons for an archived run", () => {
    renderButtons(buildRun({ status: "archived" }));

    expect(
      screen.queryByRole("button", { name: /Publish|Unpublish|Archive/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Duplicate Sunday Long Run" })).toBeInTheDocument();
  });

  it("shows the server message when an action is refused", async () => {
    runActionMock.mockRejectedValue(
      new ApiError(
        422,
        "RUN_NOT_READY_TO_PUBLISH",
        "A run needs a banner before it can be published.",
      ),
    );
    renderButtons(buildRun({ status: "draft" }));

    await userEvent.click(screen.getByRole("button", { name: "Publish Sunday Long Run" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("A run needs a banner before it can be published."),
    );
    expect(screen.getByRole("button", { name: "Publish Sunday Long Run" })).toBeEnabled();
  });

  it("shows a general message for an unknown failure", async () => {
    runActionMock.mockRejectedValue(new Error("offline"));
    renderButtons();

    await userEvent.click(screen.getByRole("button", { name: "Unpublish Sunday Long Run" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });
});
