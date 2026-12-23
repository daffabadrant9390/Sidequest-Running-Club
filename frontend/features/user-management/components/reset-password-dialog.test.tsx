import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { resetUserPassword } from "../api/user-management-api";
import { useUserDialogStore } from "../store/user-dialog-store";
import { buildManagedUser } from "../test-support/build-managed-user";
import { ResetPasswordDialog } from "./reset-password-dialog";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/user-management-api");

const resetUserPasswordMock = jest.mocked(resetUserPassword);
const person = buildManagedUser();

function renderDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ResetPasswordDialog user={person} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useUserDialogStore.setState({ openDialog: { kind: "reset-password", user: person } });
});

describe("ResetPasswordDialog", () => {
  it("names the person", () => {
    renderDialog();

    expect(screen.getByRole("dialog", { name: "Reset password" })).toHaveAccessibleDescription(
      /Rina Putri/,
    );
  });

  it("rejects a weak password", async () => {
    renderDialog();

    await userEvent.type(screen.getByLabelText("Temporary password"), "123456789012");
    await userEvent.click(screen.getByRole("button", { name: "Set password" }));

    expect(await screen.findByText("Include at least one letter.")).toBeInTheDocument();
    expect(resetUserPasswordMock).not.toHaveBeenCalled();
  });

  it("sets the password, shows a toast and closes", async () => {
    resetUserPasswordMock.mockResolvedValue(person);
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Generate" }));
    await userEvent.click(screen.getByRole("button", { name: "Set password" }));

    await waitFor(() => expect(resetUserPasswordMock).toHaveBeenCalledTimes(1));
    expect(resetUserPasswordMock).toHaveBeenCalledWith(
      person.id,
      expect.stringMatching(/^\w{16}$/),
    );
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("Rina Putri"));
    await waitFor(() => expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" }));
  });

  it("shows the server message when it fails and stays open", async () => {
    resetUserPasswordMock.mockRejectedValue(new ApiError(404, "USER_NOT_FOUND", "No such person."));
    renderDialog();

    await userEvent.type(screen.getByLabelText("Temporary password"), "Lari-pagi-2026");
    await userEvent.click(screen.getByRole("button", { name: "Set password" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("No such person."));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows a general message for an unknown failure", async () => {
    resetUserPasswordMock.mockRejectedValue(new Error("offline"));
    renderDialog();

    await userEvent.type(screen.getByLabelText("Temporary password"), "Lari-pagi-2026");
    await userEvent.click(screen.getByRole("button", { name: "Set password" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("closes with Cancel", async () => {
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" });
  });
});
