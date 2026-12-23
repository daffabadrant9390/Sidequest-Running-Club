import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { deleteUser } from "../api/user-management-api";
import { useUserDialogStore } from "../store/user-dialog-store";
import { buildManagedUser } from "../test-support/build-managed-user";
import { DeleteUserDialog } from "./delete-user-dialog";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/user-management-api");

const deleteUserMock = jest.mocked(deleteUser);
const person = buildManagedUser();

function renderDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DeleteUserDialog user={person} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useUserDialogStore.setState({ openDialog: { kind: "delete", user: person } });
});

describe("DeleteUserDialog", () => {
  it("says who is removed and that it cannot be undone", () => {
    renderDialog();

    expect(screen.getByRole("dialog", { name: "Remove person" })).toHaveAccessibleDescription(
      /Rina Putri.*rina@example.test.*cannot be undone/,
    );
  });

  it("removes the person, shows a toast and closes", async () => {
    deleteUserMock.mockResolvedValue();
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(deleteUserMock).toHaveBeenCalledWith(person.id));
    expect(toast.success).toHaveBeenCalledWith("Rina Putri was removed.");
    await waitFor(() => expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" }));
  });

  it("shows the server message when it is refused and lets the admin try again", async () => {
    deleteUserMock.mockRejectedValue(
      new ApiError(409, "LAST_ADMIN", "There must be at least one admin."),
    );
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("There must be at least one admin."),
    );
    expect(screen.getByRole("button", { name: "Remove" })).toBeEnabled();
  });

  it("shows a general message for an unknown failure", async () => {
    deleteUserMock.mockRejectedValue(new Error("offline"));
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("closes with Cancel without removing anyone", async () => {
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(deleteUserMock).not.toHaveBeenCalled();
    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" });
  });
});
