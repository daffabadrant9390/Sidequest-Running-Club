import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { runAction } from "../api/weekly-runs-api";
import { buildRun } from "../test-support/build-run";
import { RunArchiveButton } from "./run-archive-button";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/weekly-runs-api");

const runActionMock = jest.mocked(runAction);

function renderButton(props: { run?: ReturnType<typeof buildRun>; disabled?: boolean } = {}) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RunArchiveButton run={props.run ?? buildRun()} disabled={props.disabled} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  runActionMock.mockResolvedValue(buildRun());
});

describe("RunArchiveButton", () => {
  it("asks first and archives only after the admin confirms", async () => {
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Archive Sunday Long Run" }));
    expect(runActionMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));

    await waitFor(() => expect(runActionMock).toHaveBeenCalledWith(expect.any(String), "archive"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("does not archive when the admin cancels", async () => {
    renderButton();

    await userEvent.click(screen.getByRole("button", { name: "Archive Sunday Long Run" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(runActionMock).not.toHaveBeenCalled();
  });

  it("is held while the parent is busy with another action", () => {
    renderButton({ disabled: true });

    expect(screen.getByRole("button", { name: "Archive Sunday Long Run" })).toBeDisabled();
  });

  it("shows nothing for a run that is already archived", () => {
    renderButton({ run: buildRun({ status: "archived" }) });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
