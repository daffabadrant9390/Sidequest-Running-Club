import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { ApiError } from "@/lib/api/api-error";
import { downloadFile } from "@/lib/download-file";

import { fetchRegistrationsCsv, listRegistrations } from "../api/registration-api";
import { buildRegistration } from "../test-support/build-registration";
import { RegistrationsPanel } from "./registrations-panel";
import { chooseListOption } from "@/components/ui/test-support/choose-form-options";

const pushMock = jest.fn();
const replaceMock = jest.fn();
let currentQuery = "";
jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/runs/run-1",
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/registration-api");
jest.mock("@/lib/download-file");

const listMock = jest.mocked(listRegistrations);
const fetchCsvMock = jest.mocked(fetchRegistrationsCsv);
const budi = buildRegistration();
const sari = buildRegistration({
  id: "1a2b3c4d-1111-4222-8333-444455556677",
  fullName: "Sari Dewi",
  whatsappNumber: "+628111222333",
  isFirstTime: true,
});
const cancelled = buildRegistration({
  id: "2b3c4d5e-1111-4222-8333-444455556688",
  fullName: "Tono",
  whatsappNumber: "+628999000111",
  status: "cancelled",
});

function listOf(registrations = [budi, sari], totalCount = registrations.length) {
  return { registrations, page: 1, pageSize: 50, totalCount };
}

function renderPanel(run = buildRun()) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RegistrationsPanel run={run} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  currentQuery = "";
  listMock.mockResolvedValue(listOf());
});

describe("RegistrationsPanel", () => {
  it("shows how many people joined and the list", async () => {
    renderPanel();

    expect(screen.getByRole("status")).toHaveTextContent("Loading registrations");
    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
    expect(screen.getByText("Sari Dewi")).toBeInTheDocument();
    expect(screen.getByText("12 registered of 30 spots")).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith(expect.any(String), {
      search: "",
      runnerType: "all",
      page: 1,
    });
  });

  it("shows only the count when the run has no capacity", async () => {
    renderPanel(buildRun({ capacity: null }));

    expect(await screen.findByText("12 registered")).toBeInTheDocument();
  });

  it("says so when nobody has registered", async () => {
    listMock.mockResolvedValue(listOf([]));
    renderPanel();

    expect(await screen.findByText("No one has registered yet.")).toBeInTheDocument();
  });

  it("searches and filters once the admin applies them", async () => {
    renderPanel();
    await screen.findByText("Budi Santoso");

    await userEvent.type(screen.getByLabelText("Search registrations"), "zzz");
    await chooseListOption(screen.getByLabelText("Show"), "First-timers");

    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("list", { name: "Selected filters" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/runs/run-1?search=zzz&runnerType=first-timers");
  });

  it("asks the server for the search and runner type in the address", async () => {
    currentQuery = "search=zzz&runnerType=returning&page=2";
    listMock.mockResolvedValue(listOf([budi], 120));
    renderPanel();

    await screen.findByText("Budi Santoso");
    expect(listMock).toHaveBeenLastCalledWith(expect.any(String), {
      search: "zzz",
      runnerType: "returning",
      page: 2,
    });
  });

  it("says when the search finds nobody", async () => {
    currentQuery = "search=zzz";
    listMock.mockResolvedValue(listOf([]));
    renderPanel();

    expect(await screen.findByText("No one matches your search.")).toBeInTheDocument();
  });

  it("keeps other parts of the address when applying", async () => {
    currentQuery = "tab=registrations";
    renderPanel();
    await screen.findByText("Budi Santoso");

    await userEvent.type(screen.getByLabelText("Search registrations"), "bud");
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    expect(pushMock).toHaveBeenCalledWith("/admin/runs/run-1?tab=registrations&search=bud");
  });
  it("ignores a runner type in the address that does not exist", async () => {
    currentQuery = "runnerType=nonsense";
    renderPanel();

    await screen.findByText("Budi Santoso");
    expect(listMock).toHaveBeenLastCalledWith(expect.any(String), {
      search: "",
      runnerType: "all",
      page: 1,
    });
  });
  it("shows the error and tries again", async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, "SERVER_ERROR", "The server is down."));
    renderPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent("The server is down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
  });

  it("shows a general message when the error is unknown", async () => {
    listMock.mockRejectedValueOnce(new Error("boom"));
    renderPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We could not load the registrations.",
    );
  });

  it("moves between pages through the address", async () => {
    listMock.mockResolvedValue(listOf([budi], 120));
    renderPanel();

    expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy numbers on this page" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/runs/run-1?page=2");
  });

  it("steps back when the page in the address no longer exists", async () => {
    currentQuery = "page=2";
    listMock.mockResolvedValue(listOf([budi], 10));
    renderPanel();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/runs/run-1"));
  });
  it("copies the numbers of everyone who is still registered", async () => {
    listMock.mockResolvedValue(listOf([budi, sari, cancelled]));
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText("Budi Santoso");

    await user.click(screen.getByRole("button", { name: "Copy numbers" }));

    await expect(navigator.clipboard.readText()).resolves.toBe("+628123456789\n+628111222333");
    expect(toast.success).toHaveBeenCalledWith("Copied 2 WhatsApp numbers.");
  });

  it("uses the singular for one number", async () => {
    listMock.mockResolvedValue(listOf([budi]));
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText("Budi Santoso");

    await user.click(screen.getByRole("button", { name: "Copy numbers" }));

    expect(toast.success).toHaveBeenCalledWith("Copied 1 WhatsApp number.");
  });

  it("says so when there are no numbers to copy", async () => {
    listMock.mockResolvedValue(listOf([cancelled]));
    renderPanel();
    await screen.findByText("Tono");

    await userEvent.setup().click(screen.getByRole("button", { name: "Copy numbers" }));

    expect(toast.error).toHaveBeenCalledWith("There are no numbers to copy.");
  });

  it("tells the admin when the browser refuses to copy", async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText("Budi Santoso");
    jest.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));

    await user.click(screen.getByRole("button", { name: "Copy numbers" }));

    expect(toast.error).toHaveBeenCalledWith("We could not copy the numbers. Please try again.");
  });

  it("downloads the CSV and says so", async () => {
    const fileBlob = new Blob(["a,b"]);
    fetchCsvMock.mockResolvedValue({ fileBlob, fileName: "run.csv" });
    renderPanel();
    await screen.findByText("Budi Santoso");

    await userEvent.click(screen.getByRole("button", { name: "Export CSV" }));

    await waitFor(() => expect(downloadFile).toHaveBeenCalledWith(fileBlob, "run.csv"));
    expect(toast.success).toHaveBeenCalledWith("The CSV was downloaded.");
  });

  it("shows the server message when the export fails", async () => {
    fetchCsvMock.mockRejectedValue(new ApiError(404, "RUN_NOT_FOUND", "This run does not exist."));
    renderPanel();
    await screen.findByText("Budi Santoso");

    await userEvent.click(screen.getByRole("button", { name: "Export CSV" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("This run does not exist."));
    expect(downloadFile).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeEnabled();
  });

  it("shows a general message when the export fails for another reason", async () => {
    fetchCsvMock.mockRejectedValue(new Error("offline"));
    renderPanel();
    await screen.findByText("Budi Santoso");

    await userEvent.click(screen.getByRole("button", { name: "Export CSV" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("We could not download the CSV. Please try again."),
    );
  });
});
