import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { changeOwnPassword } from "../api/authentication-api";
import { ChangePasswordForm } from "./change-password-form";

const replaceMock = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: replaceMock }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/authentication-api");

const changeOwnPasswordMock = jest.mocked(changeOwnPassword);

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ChangePasswordForm />
    </QueryClientProvider>,
  );
}

async function fillAndSubmit(newPassword = "a-brand-new-password", repeated = newPassword) {
  await userEvent.type(screen.getByLabelText("Current password"), "temporary-password-1");
  await userEvent.type(screen.getByLabelText("New password"), newPassword);
  await userEvent.type(screen.getByLabelText("Repeat the new password"), repeated);
  await userEvent.click(screen.getByRole("button", { name: "Save new password" }));
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("ChangePasswordForm", () => {
  it("checks the new password before calling the server", async () => {
    renderForm();

    await fillAndSubmit("short", "short");

    expect(await screen.findByText("Use at least 12 characters.")).toBeInTheDocument();
    expect(changeOwnPasswordMock).not.toHaveBeenCalled();
  });

  it("asks to repeat the same password", async () => {
    renderForm();

    await fillAndSubmit("a-brand-new-password", "another-password-1");

    expect(await screen.findByText("The two passwords are not the same.")).toBeInTheDocument();
  });

  it("saves the password and opens the dashboard", async () => {
    changeOwnPasswordMock.mockResolvedValue({
      id: "0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11",
      email: "admin@example.test",
      displayName: "Admin",
      phoneNumber: null,
      role: "admin",
      mustChangePassword: false,
    });
    renderForm();

    await fillAndSubmit();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin"));
    expect(changeOwnPasswordMock).toHaveBeenCalledWith({
      currentPassword: "temporary-password-1",
      newPassword: "a-brand-new-password",
    });
    expect(toast.success).toHaveBeenCalled();
  });

  it("shows a wrong current password next to that field", async () => {
    changeOwnPasswordMock.mockRejectedValue(
      new ApiError(422, "CURRENT_PASSWORD_WRONG", "The current password is not correct."),
    );
    renderForm();

    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The current password is not correct.",
    );
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("shows a general error toast for other failures", async () => {
    changeOwnPasswordMock.mockRejectedValue(new Error("boom"));
    renderForm();

    await fillAndSubmit();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });
});
