import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { createUser, updateUser } from "../api/user-management-api";
import { useUserDialogStore } from "../store/user-dialog-store";
import { buildManagedUser } from "../test-support/build-managed-user";
import { UserFormDialog } from "./user-form-dialog";
import { chooseListOption } from "@/components/ui/test-support/choose-form-options";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/user-management-api");

const createUserMock = jest.mocked(createUser);
const updateUserMock = jest.mocked(updateUser);
const person = buildManagedUser();

function renderDialog(props: Parameters<typeof UserFormDialog>[0]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidateQueries = jest.spyOn(queryClient, "invalidateQueries");
  render(
    <QueryClientProvider client={queryClient}>
      <UserFormDialog {...props} />
    </QueryClientProvider>,
  );
  return { invalidateQueries };
}

async function fillValidNewPerson() {
  await userEvent.type(screen.getByLabelText("Name"), "Rina Putri");
  await userEvent.type(screen.getByLabelText("Email"), "Rina@Example.test");
  await userEvent.type(screen.getByLabelText("Temporary password"), "Lari-pagi-2026");
}

beforeEach(() => {
  jest.clearAllMocks();
  useUserDialogStore.setState({ openDialog: { kind: "create" } });
});

describe("UserFormDialog when adding a person", () => {
  it("shows what is missing and sends nothing", async () => {
    renderDialog({ mode: "create" });

    await userEvent.click(screen.getByRole("button", { name: "Add person" }));

    expect(await screen.findByText("Enter the person's name.")).toBeInTheDocument();
    expect(screen.getByText("Enter the email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter a temporary password.")).toBeInTheDocument();
    expect(createUserMock).not.toHaveBeenCalled();
  });

  it("explains each field that does not fit its meaning", async () => {
    renderDialog({ mode: "create" });

    await userEvent.type(screen.getByLabelText("Name"), "R2D2");
    await userEvent.type(screen.getByLabelText("Email"), "rina-at-example");
    await userEvent.type(screen.getByLabelText("Phone number (optional)"), "812");
    await userEvent.type(screen.getByLabelText("Temporary password"), "short");
    await userEvent.click(screen.getByRole("button", { name: "Add person" }));

    expect(await screen.findByText(/Use letters only/)).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid email address/)).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number for the selected country.")).toBeVisible();
    expect(screen.getByText("Use at least 12 characters.")).toBeInTheDocument();
    expect(createUserMock).not.toHaveBeenCalled();
  });

  it("fills in a strong password with the Generate button", async () => {
    renderDialog({ mode: "create" });

    await userEvent.click(screen.getByRole("button", { name: "Generate" }));

    const passwordField = screen.getByLabelText("Temporary password") as HTMLInputElement;
    expect(passwordField.value).toMatch(/^[A-Za-z0-9]{16}$/);
  });

  it("adds the person, refreshes the list, shows a toast and closes", async () => {
    createUserMock.mockResolvedValue(person);
    const { invalidateQueries } = renderDialog({ mode: "create" });

    await fillValidNewPerson();
    await userEvent.type(screen.getByLabelText("Phone number (optional)"), "812 3456 789");
    await chooseListOption(screen.getByLabelText("Role"), "Admin");
    await userEvent.click(screen.getByRole("button", { name: "Add person" }));

    await waitFor(() => expect(createUserMock).toHaveBeenCalledTimes(1));
    expect(createUserMock).toHaveBeenCalledWith({
      displayName: "Rina Putri",
      email: "Rina@Example.test",
      phoneNumber: "+628123456789",
      role: "admin",
      temporaryPassword: "Lari-pagi-2026",
    });
    await waitFor(() => expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" }));
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("Rina Putri was added"));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["users"] });
  });

  it("adds a person without a phone number", async () => {
    createUserMock.mockResolvedValue(person);
    renderDialog({ mode: "create" });

    await fillValidNewPerson();
    await userEvent.click(screen.getByRole("button", { name: "Add person" }));

    await waitFor(() => expect(createUserMock).toHaveBeenCalled());
    expect(createUserMock.mock.calls[0]?.[0].phoneNumber).toBeUndefined();
  });

  it("points at the email field when the email is already used", async () => {
    createUserMock.mockRejectedValue(
      new ApiError(409, "EMAIL_ALREADY_USED", "That email is already used."),
    );
    renderDialog({ mode: "create" });

    await fillValidNewPerson();
    await userEvent.click(screen.getByRole("button", { name: "Add person" }));

    expect(
      await screen.findByText("Someone else already uses this email address."),
    ).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("That email is already used.");
    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "create" });
  });

  it("shows a toast and stays open for any other error", async () => {
    createUserMock.mockRejectedValue(new Error("offline"));
    renderDialog({ mode: "create" });

    await fillValidNewPerson();
    await userEvent.click(screen.getByRole("button", { name: "Add person" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
    expect(screen.getByRole("dialog", { name: "Add a person" })).toBeInTheDocument();
  });

  it("closes with Cancel", async () => {
    renderDialog({ mode: "create" });

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" });
  });
});

describe("UserFormDialog when editing a person", () => {
  it("starts with the details of the person and has no password field", () => {
    renderDialog({ mode: "edit", userToEdit: person, isEditingOwnAccount: false });

    expect(screen.getByLabelText("Name")).toHaveValue("Rina Putri");
    expect(screen.getByLabelText("Email")).toHaveValue("rina@example.test");
    expect(screen.getByLabelText("Phone number (optional)")).toHaveValue("+62 812 3456 789");
    expect(screen.getByLabelText("Role")).toHaveTextContent("Member");
    expect(screen.queryByLabelText("Temporary password")).not.toBeInTheDocument();
  });

  it("saves the changes", async () => {
    updateUserMock.mockResolvedValue(person);
    useUserDialogStore.setState({ openDialog: { kind: "edit", user: person } });
    renderDialog({ mode: "edit", userToEdit: person, isEditingOwnAccount: false });

    await userEvent.clear(screen.getByLabelText("Name"));
    await userEvent.type(screen.getByLabelText("Name"), "Rina Sari");
    await chooseListOption(screen.getByLabelText("Role"), "Admin");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateUserMock).toHaveBeenCalledTimes(1));
    expect(updateUserMock).toHaveBeenCalledWith(person.id, {
      displayName: "Rina Sari",
      email: "rina@example.test",
      phoneNumber: "+628123456789",
      role: "admin",
    });
    expect(toast.success).toHaveBeenCalledWith("Saved the changes to Rina Sari.");
    await waitFor(() => expect(useUserDialogStore.getState().openDialog).toEqual({ kind: "none" }));
  });

  it("clears the phone number when it is erased", async () => {
    updateUserMock.mockResolvedValue(person);
    renderDialog({ mode: "edit", userToEdit: person, isEditingOwnAccount: false });

    await userEvent.clear(screen.getByLabelText("Phone number (optional)"));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateUserMock).toHaveBeenCalled());
    expect(updateUserMock.mock.calls[0]?.[1].phoneNumber).toBeNull();
  });

  it("does not let admins change their own role", async () => {
    updateUserMock.mockResolvedValue(person);
    renderDialog({
      mode: "edit",
      userToEdit: buildManagedUser({ role: "admin" }),
      isEditingOwnAccount: true,
    });

    expect(screen.getByLabelText("Role")).toBeDisabled();
    expect(screen.getByText("You cannot change your own role.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateUserMock).toHaveBeenCalled());
    expect(updateUserMock.mock.calls[0]?.[1]).not.toHaveProperty("role");
  });

  it("still checks the fields before saving", async () => {
    renderDialog({ mode: "edit", userToEdit: person, isEditingOwnAccount: false });

    await userEvent.clear(screen.getByLabelText("Email"));
    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText(/Enter a valid email address/)).toBeInTheDocument();
    expect(updateUserMock).not.toHaveBeenCalled();
  });
});
