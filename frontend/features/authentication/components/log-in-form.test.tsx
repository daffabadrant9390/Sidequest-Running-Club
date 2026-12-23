import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { logIn } from "../api/authentication-api";
import { LogInForm } from "./log-in-form";

const replaceMock = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: replaceMock }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/authentication-api");

const logInMock = jest.mocked(logIn);

const user = {
  id: "0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11",
  email: "admin@example.test",
  displayName: "Admin",
  phoneNumber: null,
  role: "admin" as const,
  mustChangePassword: false,
};

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LogInForm />
    </QueryClientProvider>,
  );
}

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText("Email"), "admin@example.test");
  await userEvent.type(screen.getByLabelText("Password"), "secret-password");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("LogInForm", () => {
  it("shows what is missing and does not call the server", async () => {
    renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter your email.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(logInMock).not.toHaveBeenCalled();
  });

  it("signs in and opens the dashboard", async () => {
    logInMock.mockResolvedValue(user);
    renderForm();

    await fillAndSubmit();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin"));
    expect(logInMock).toHaveBeenCalledWith({
      email: "admin@example.test",
      password: "secret-password",
    });
    expect(toast.success).toHaveBeenCalled();
  });

  it("sends a person with a temporary password to change it first", async () => {
    logInMock.mockResolvedValue({ ...user, mustChangePassword: true });
    renderForm();

    await fillAndSubmit();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/change-password"));
  });

  it("shows wrong credentials next to the password", async () => {
    logInMock.mockRejectedValue(
      new ApiError(401, "INVALID_CREDENTIALS", "Email or password is wrong."),
    );
    renderForm();

    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is wrong.");
    expect(toast.error).toHaveBeenCalledWith("Email or password is wrong.");
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("shows a general error toast for other failures", async () => {
    logInMock.mockRejectedValue(new Error("boom"));
    renderForm();

    await fillAndSubmit();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });
});
