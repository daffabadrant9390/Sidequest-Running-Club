import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { getCurrentUser } from "@/features/authentication/api/authentication-api";
import { ApiError } from "@/lib/api/api-error";

import { listUsers } from "../api/user-management-api";
import { useUserDialogStore } from "../store/user-dialog-store";
import { buildManagedUser } from "../test-support/build-managed-user";
import { UserManagementScreen } from "./user-management-screen";
import { chooseListOption } from "@/components/ui/test-support/choose-form-options";

const pushMock = jest.fn();
const replaceMock = jest.fn();
let currentQuery = "";
jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/users",
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("@/features/authentication/api/authentication-api");
jest.mock("../api/user-management-api");

const listUsersMock = jest.mocked(listUsers);
const getCurrentUserMock = jest.mocked(getCurrentUser);

const signedInAdmin = buildManagedUser({
  id: "0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11",
  displayName: "Dina Admin",
  email: "dina@example.test",
  role: "admin",
});
const member = buildManagedUser();

function listOf(users = [signedInAdmin, member], totalCount = users.length) {
  return { users, page: 1, pageSize: 20, totalCount };
}

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <UserManagementScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  currentQuery = "";
  useUserDialogStore.getState().closeDialog();
  getCurrentUserMock.mockResolvedValue({
    id: signedInAdmin.id,
    email: signedInAdmin.email,
    displayName: signedInAdmin.displayName,
    phoneNumber: null,
    role: "admin",
    mustChangePassword: false,
  });
  listUsersMock.mockResolvedValue(listOf());
});

describe("UserManagementScreen", () => {
  it("shows a loading message and then the people", async () => {
    renderScreen();

    expect(screen.getByRole("status")).toHaveTextContent("Loading people");
    expect(await screen.findByText("Rina Putri")).toBeInTheDocument();
    expect(screen.getByText("Dina Admin")).toBeInTheDocument();
    expect(await screen.findByText("You")).toBeInTheDocument();
  });

  it("says so when nobody has been added", async () => {
    listUsersMock.mockResolvedValue(listOf([]));
    renderScreen();

    expect(await screen.findByText("No one has been added yet.")).toBeInTheDocument();
  });

  it("shows the error and tries again", async () => {
    listUsersMock.mockRejectedValueOnce(new ApiError(500, "SERVER_ERROR", "The server is down."));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("The server is down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Rina Putri")).toBeInTheDocument();
  });

  it("shows a general message when the error is unknown", async () => {
    listUsersMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the people.");
  });

  it("searches and filters once the admin applies them", async () => {
    renderScreen();
    await screen.findByText("Rina Putri");

    await userEvent.type(screen.getByLabelText("Search people"), "rina");
    await chooseListOption(screen.getByLabelText("Role"), "Admin");

    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("list", { name: "Selected filters" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/users?search=rina&role=admin");
  });

  it("asks the server for the search and role in the address", async () => {
    currentQuery = "search=rina&role=admin&page=2";
    listUsersMock.mockResolvedValue(listOf([member], 45));
    renderScreen();

    await screen.findByText("Rina Putri");
    expect(listUsersMock).toHaveBeenLastCalledWith({ search: "rina", role: "admin", page: 2 });
  });

  it("removes the search chip and keeps the role until Apply", async () => {
    currentQuery = "search=rina&role=admin";
    renderScreen();
    await screen.findByText("Rina Putri");

    await userEvent.click(screen.getByRole("button", { name: "Remove filter Search: rina" }));
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    expect(pushMock).toHaveBeenCalledWith("/admin/users?role=admin");
  });

  it("ignores a role in the address that does not exist", async () => {
    currentQuery = "role=nonsense";
    renderScreen();

    await screen.findByText("Rina Putri");
    expect(listUsersMock).toHaveBeenLastCalledWith({ search: "", role: "all", page: 1 });
  });
  it("says when the search finds nobody", async () => {
    currentQuery = "search=zzz";
    listUsersMock.mockResolvedValue(listOf([]));
    renderScreen();

    expect(await screen.findByText("No one matches your search.")).toBeInTheDocument();
  });
  it("applies nothing until Apply, and Clear empties the inputs", async () => {
    renderScreen();
    await screen.findByText("Rina Putri");
    await userEvent.type(screen.getByLabelText("Search people"), "x");

    await userEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.getByLabelText("Search people")).toHaveValue("");
    expect(pushMock).not.toHaveBeenCalled();
  });
  it("moves between pages through the address", async () => {
    listUsersMock.mockResolvedValue(listOf([member], 45));
    renderScreen();

    expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/users?page=2");
  });
  it("hides the page controls when everything fits on one page", async () => {
    renderScreen();
    await screen.findByText("Rina Putri");

    expect(screen.queryByRole("navigation", { name: "Pages" })).not.toBeInTheDocument();
  });

  it("steps back when the page it is on no longer exists", async () => {
    currentQuery = "page=2";
    listUsersMock.mockResolvedValue(listOf([member], 5));
    renderScreen();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/users"));
  });
  it("opens the dialog for each action", async () => {
    renderScreen();
    await screen.findByText("Rina Putri");

    await userEvent.click(screen.getByRole("button", { name: "Add person" }));
    expect(screen.getByRole("dialog", { name: "Add a person" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByRole("button", { name: "Edit Rina Putri" }));
    expect(screen.getByRole("dialog", { name: "Edit person" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByRole("button", { name: "Reset password of Rina Putri" }));
    expect(screen.getByRole("dialog", { name: "Reset password" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await userEvent.click(screen.getByRole("button", { name: "Remove Rina Putri" }));
    expect(screen.getByRole("dialog", { name: "Remove person" })).toBeInTheDocument();
  });

  it("locks the role in the edit dialog of the signed-in admin", async () => {
    renderScreen();
    await screen.findByText("You");

    await userEvent.click(screen.getByRole("button", { name: "Edit Dina Admin" }));

    const editDialog = screen.getByRole("dialog", { name: "Edit person" });
    expect(within(editDialog).getByLabelText("Role")).toBeDisabled();
  });
});
