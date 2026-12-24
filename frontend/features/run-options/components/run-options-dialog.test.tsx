import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import {
  createDistanceOption,
  createPaceOption,
  deleteDistanceOption,
  deletePaceOption,
  listDistanceOptions,
  listPaceOptions,
  updateDistanceOption,
  updatePaceOption,
} from "../api/run-option-api";
import { RunOptionsDialog } from "./run-options-dialog";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/run-option-api");

const fifteen = {
  id: "00000000-0000-4000-8000-0000000000d1",
  amount: 15,
  unit: "k" as const,
  label: "15K",
};
const easy = { id: "00000000-0000-4000-8000-0000000000a1", name: "Easy" };

function renderDialog() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onClose = jest.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <RunOptionsDialog onClose={onClose} />
    </QueryClientProvider>,
  );
  return { onClose };
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(listDistanceOptions).mockResolvedValue([fifteen]);
  jest.mocked(listPaceOptions).mockResolvedValue([easy]);
});

describe("distances", () => {
  it("lists the distances and adds a new one", async () => {
    jest
      .mocked(createDistanceOption)
      .mockResolvedValue({ id: "x", amount: 800, unit: "meter", label: "800m" });
    renderDialog();

    expect(await screen.findByRole("list", { name: "Distances" })).toHaveTextContent("15K");
    await userEvent.type(screen.getByLabelText("Distance"), "800");
    await userEvent.click(screen.getByLabelText("Unit"));
    await userEvent.click(await screen.findByRole("option", { name: "Meter" }));
    await userEvent.click(screen.getByRole("button", { name: "Add distance" }));

    await waitFor(() =>
      expect(createDistanceOption).toHaveBeenCalledWith({ amount: 800, unit: "meter" }),
    );
    expect(toast.success).toHaveBeenCalledWith("800m is now an option.");
    expect(screen.getByLabelText("Distance")).toHaveValue("");
  });

  it("explains a wrong distance and sends nothing", async () => {
    renderDialog();
    await screen.findByRole("list", { name: "Distances" });

    await userEvent.click(screen.getByRole("button", { name: "Add distance" }));

    expect(await screen.findByText("Enter the distance, for example 15.")).toBeInTheDocument();
    expect(createDistanceOption).not.toHaveBeenCalled();
  });

  it("shows the message of the server when adding fails", async () => {
    jest
      .mocked(createDistanceOption)
      .mockRejectedValue(
        new ApiError(409, "DISTANCE_OPTION_EXISTS", "15K is already in the list."),
      );
    renderDialog();
    await screen.findByRole("list", { name: "Distances" });

    await userEvent.type(screen.getByLabelText("Distance"), "15");
    await userEvent.click(screen.getByRole("button", { name: "Add distance" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("15K is already in the list."));
  });

  it("changes a distance, and can stop changing it", async () => {
    jest.mocked(updateDistanceOption).mockResolvedValue({ ...fifteen, amount: 16, label: "16K" });
    renderDialog();

    await userEvent.click(await screen.findByRole("button", { name: "Edit 15K" }));
    expect(screen.getByLabelText("Distance")).toHaveValue("15");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByLabelText("Distance")).toHaveValue("");

    await userEvent.click(screen.getByRole("button", { name: "Edit 15K" }));
    await userEvent.clear(screen.getByLabelText("Distance"));
    await userEvent.type(screen.getByLabelText("Distance"), "16");
    await userEvent.click(screen.getByRole("button", { name: "Save change" }));

    await waitFor(() =>
      expect(updateDistanceOption).toHaveBeenCalledWith(fifteen.id, { amount: 16, unit: "k" }),
    );
    expect(toast.success).toHaveBeenCalledWith("Changed it to 16K.");
  });

  it("removes a distance only after the admin confirms", async () => {
    jest.mocked(deleteDistanceOption).mockResolvedValue(undefined);
    renderDialog();

    await userEvent.click(await screen.findByRole("button", { name: "Delete 15K" }));
    expect(deleteDistanceOption).not.toHaveBeenCalled();
    const confirmation = await screen.findByRole("dialog", { name: "Remove 15K?" });
    await userEvent.click(within(confirmation).getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(deleteDistanceOption).toHaveBeenCalledWith(fifteen.id));
    expect(toast.success).toHaveBeenCalledWith("Removed 15K.");
  });

  it("shows why removing failed and keeps asking", async () => {
    jest.mocked(deleteDistanceOption).mockRejectedValue(new Error("offline"));
    renderDialog();

    await userEvent.click(await screen.findByRole("button", { name: "Delete 15K" }));
    const confirmation = await screen.findByRole("dialog", { name: "Remove 15K?" });
    await userEvent.click(within(confirmation).getByRole("button", { name: "Remove" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
    await userEvent.click(within(confirmation).getByRole("button", { name: "Cancel" }));
  });

  it("explains an empty list and a failed load", async () => {
    jest.mocked(listDistanceOptions).mockResolvedValueOnce([]);
    const first = renderDialog();
    expect(await screen.findByText("No distances yet.")).toBeInTheDocument();
    expect(first.onClose).not.toHaveBeenCalled();
  });

  it("offers to try again when the list cannot be loaded", async () => {
    jest.mocked(listDistanceOptions).mockRejectedValueOnce(new Error("offline"));
    renderDialog();

    expect(await screen.findByText("We could not load the distances.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("list", { name: "Distances" })).toBeInTheDocument();
  });

  it("stops changing a distance that was removed meanwhile", async () => {
    jest.mocked(deleteDistanceOption).mockResolvedValue(undefined);
    renderDialog();

    await userEvent.click(await screen.findByRole("button", { name: "Edit 15K" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete 15K" }));
    const confirmation = await screen.findByRole("dialog", { name: "Remove 15K?" });
    await userEvent.click(within(confirmation).getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(screen.getByLabelText("Distance")).toHaveValue(""));
    expect(screen.getByRole("button", { name: "Add distance" })).toBeInTheDocument();
  });
});

describe("pace groups", () => {
  async function openPaceTab() {
    renderDialog();
    await userEvent.click(await screen.findByRole("tab", { name: "Pace groups" }));
    return screen.findByRole("list", { name: "Pace groups" });
  }

  it("adds a pace group", async () => {
    jest.mocked(createPaceOption).mockResolvedValue({ id: "n", name: "Fast" });
    await openPaceTab();

    await userEvent.type(screen.getByLabelText("Name"), "Fast");
    await userEvent.click(screen.getByRole("button", { name: "Add pace group" }));

    await waitFor(() => expect(createPaceOption).toHaveBeenCalledWith({ name: "Fast" }));
    expect(toast.success).toHaveBeenCalledWith("Fast is now an option.");
  });

  it("explains an empty name and shows a failure", async () => {
    jest
      .mocked(createPaceOption)
      .mockRejectedValue(new ApiError(409, "PACE_OPTION_EXISTS", "Easy is already in the list."));
    await openPaceTab();

    await userEvent.click(screen.getByRole("button", { name: "Add pace group" }));
    expect(await screen.findByText("Enter a name, for example Easy.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Name"), "easy");
    await userEvent.click(screen.getByRole("button", { name: "Add pace group" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Easy is already in the list."));
  });

  it("changes a pace group", async () => {
    jest.mocked(updatePaceOption).mockResolvedValue({ ...easy, name: "Relaxed" });
    await openPaceTab();

    await userEvent.click(screen.getByRole("button", { name: "Edit Easy" }));
    await userEvent.clear(screen.getByLabelText("Name"));
    await userEvent.type(screen.getByLabelText("Name"), "Relaxed");
    await userEvent.click(screen.getByRole("button", { name: "Save change" }));

    await waitFor(() =>
      expect(updatePaceOption).toHaveBeenCalledWith(easy.id, { name: "Relaxed" }),
    );
    expect(toast.success).toHaveBeenCalledWith("Changed it to Relaxed.");
  });

  it("removes a pace group after the admin confirms", async () => {
    jest.mocked(deletePaceOption).mockResolvedValue(undefined);
    await openPaceTab();

    await userEvent.click(screen.getByRole("button", { name: "Edit Easy" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete Easy" }));
    const confirmation = await screen.findByRole("dialog", { name: "Remove Easy?" });
    await userEvent.click(within(confirmation).getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(deletePaceOption).toHaveBeenCalledWith(easy.id));
    expect(toast.success).toHaveBeenCalledWith("Removed Easy.");
  });

  it("shows why removing failed", async () => {
    jest.mocked(deletePaceOption).mockRejectedValue(new Error("offline"));
    await openPaceTab();

    await userEvent.click(screen.getByRole("button", { name: "Delete Easy" }));
    const confirmation = await screen.findByRole("dialog", { name: "Remove Easy?" });
    await userEvent.click(within(confirmation).getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });

  it("explains an empty list, and can retry a failed load", async () => {
    jest.mocked(listPaceOptions).mockRejectedValueOnce(new Error("offline"));
    renderDialog();
    await userEvent.click(await screen.findByRole("tab", { name: "Pace groups" }));
    expect(await screen.findByText("We could not load the pace groups.")).toBeInTheDocument();

    jest.mocked(listPaceOptions).mockResolvedValueOnce([]);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No pace groups yet.")).toBeInTheDocument();
  });
});
