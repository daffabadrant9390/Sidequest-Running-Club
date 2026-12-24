import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { ApiError } from "@/lib/api/api-error";

import { deleteRegistration, updateRegistrationStatus } from "../api/registration-api";
import { buildRegistration } from "../test-support/build-registration";
import { RegistrationListItem } from "./registration-list-item";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/registration-api");

const updateStatusMock = jest.mocked(updateRegistrationStatus);
const deleteMock = jest.mocked(deleteRegistration);
const run = buildRun();

function renderItem(registration = buildRegistration()) {
  const queryClient = new QueryClient();
  const invalidateQueries = jest.spyOn(queryClient, "invalidateQueries");
  render(
    <QueryClientProvider client={queryClient}>
      <ul>
        <RegistrationListItem registration={registration} run={run} />
      </ul>
    </QueryClientProvider>,
  );
  return { invalidateQueries };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("RegistrationListItem", () => {
  it("shows the runner's details", () => {
    renderItem(buildRegistration({ isFirstTime: true, note: "Slow please" }));

    expect(screen.getByText("Budi Santoso")).toBeInTheDocument();
    expect(screen.getByText("+628123456789")).toBeInTheDocument();
    expect(screen.getByText("budi@example.test")).toBeInTheDocument();
    expect(screen.getByText("10K · Easy pace · @budi.runs")).toBeInTheDocument();
    expect(screen.getByText("First time")).toBeInTheDocument();
    expect(screen.getByText(/Slow please/)).toBeInTheDocument();
    expect(screen.getByText(/^Registered 20 Dec/)).toBeInTheDocument();
  });

  it("leaves out the email of an older registration that has none", () => {
    renderItem(buildRegistration({ email: null }));

    expect(screen.queryByText("budi@example.test")).not.toBeInTheDocument();
    expect(screen.getByText("+628123456789")).toBeInTheDocument();
  });

  it("leaves out the details line when there are none", () => {
    renderItem(buildRegistration({ distance: null, paceGroup: null, instagramHandle: null }));

    expect(screen.queryByText(/pace|@budi\.runs/)).not.toBeInTheDocument();
  });

  it("opens WhatsApp with a reminder in a new tab", () => {
    renderItem();

    const link = screen.getByRole("link", { name: "Remind Budi Santoso on WhatsApp" });
    expect(link.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/628123456789\?text=/);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("cancels a registration, refreshes the lists and shows a toast", async () => {
    updateStatusMock.mockResolvedValue(buildRegistration({ status: "cancelled" }));
    const registration = buildRegistration();
    const { invalidateQueries } = renderItem(registration);

    await userEvent.click(screen.getByRole("button", { name: "Cancel Budi Santoso" }));

    await waitFor(() =>
      expect(updateStatusMock).toHaveBeenCalledWith(run.id, registration.id, "cancelled"),
    );
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["registrations"] });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["runs"] });
    expect(toast.success).toHaveBeenCalledWith("Budi Santoso's registration was cancelled.");
  });

  it("restores a cancelled registration and hides the WhatsApp button for it", async () => {
    updateStatusMock.mockResolvedValue(buildRegistration());
    renderItem(buildRegistration({ status: "cancelled" }));

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Restore Budi Santoso" }));

    await waitFor(() =>
      expect(updateStatusMock).toHaveBeenCalledWith(run.id, expect.any(String), "registered"),
    );
    expect(toast.success).toHaveBeenCalledWith("Budi Santoso is registered again.");
  });

  it("shows the server message when the change is refused", async () => {
    updateStatusMock.mockRejectedValue(new ApiError(409, "RUN_FULL", "This run is full."));
    renderItem(buildRegistration({ status: "cancelled" }));

    await userEvent.click(screen.getByRole("button", { name: "Restore Budi Santoso" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("This run is full."));
    expect(screen.getByRole("button", { name: "Restore Budi Santoso" })).toBeEnabled();
  });

  it("shows a general message for an unknown failure", async () => {
    updateStatusMock.mockRejectedValue(new Error("offline"));
    renderItem();

    await userEvent.click(screen.getByRole("button", { name: "Cancel Budi Santoso" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("deletes only after the admin confirms", async () => {
    deleteMock.mockResolvedValue();
    const registration = buildRegistration();
    renderItem(registration);

    await userEvent.click(screen.getByRole("button", { name: "Delete Budi Santoso" }));
    expect(deleteMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith(run.id, registration.id));
    expect(toast.success).toHaveBeenCalledWith("Budi Santoso was deleted.");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("keeps the dialog open and shows the error when deleting fails", async () => {
    deleteMock.mockRejectedValue(new ApiError(404, "REGISTRATION_NOT_FOUND", "Already gone."));
    renderItem();

    await userEvent.click(screen.getByRole("button", { name: "Delete Budi Santoso" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Already gone."));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("does not delete when the admin cancels", async () => {
    renderItem();

    await userEvent.click(screen.getByRole("button", { name: "Delete Budi Santoso" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(deleteMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
