import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ApiError } from "@/lib/api/api-error";

import { listRuns } from "../api/weekly-runs-api";
import { buildRun } from "../test-support/build-run";
import { RunListScreen } from "./run-list-screen";
import { chooseListOption } from "@/components/ui/test-support/choose-form-options";

const pushMock = jest.fn();
const replaceMock = jest.fn();
let currentQuery = "";
jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/runs",
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/weekly-runs-api");

const listRunsMock = jest.mocked(listRuns);
const sundayRun = buildRun();
const specialRun = buildRun({
  id: "7e6d5c4b-0000-4000-8000-000000000002",
  title: "Hill Special",
  kind: "special",
});

function listOf(runs = [sundayRun, specialRun], totalCount = runs.length) {
  return { runs, page: 1, pageSize: 20, totalCount };
}

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RunListScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  currentQuery = "";
  listRunsMock.mockResolvedValue(listOf());
});

describe("RunListScreen", () => {
  it("loads the upcoming runs first", async () => {
    renderScreen();

    expect(screen.getByRole("status")).toHaveTextContent("Loading runs");
    expect(await screen.findByText("Sunday Long Run")).toBeInTheDocument();
    expect(screen.getByText("Hill Special")).toBeInTheDocument();
    expect(listRunsMock).toHaveBeenCalledWith({ timeframe: "upcoming", status: "all", page: 1 });
    expect(screen.getByRole("link", { name: /New run/ })).toHaveAttribute(
      "href",
      "/admin/runs/new",
    );
  });

  it("invites the admin to create the next run when there are none", async () => {
    listRunsMock.mockResolvedValue(listOf([]));
    renderScreen();

    expect(await screen.findByText(/No upcoming runs yet/)).toBeInTheDocument();
  });

  it("reads the filters from the address and says when they match nothing", async () => {
    currentQuery = "status=archived";
    listRunsMock.mockResolvedValue(listOf([]));
    renderScreen();

    expect(await screen.findByText("No runs match these filters.")).toBeInTheDocument();
    expect(listRunsMock).toHaveBeenLastCalledWith({
      timeframe: "upcoming",
      status: "archived",
      page: 1,
    });
    expect(screen.getByText("Status: Archived")).toBeInTheDocument();
  });
  it("changes the address only after the admin applies the filters", async () => {
    renderScreen();
    await screen.findByText("Sunday Long Run");

    await chooseListOption(screen.getByLabelText("Show"), "Past runs");
    await chooseListOption(screen.getByLabelText("Status"), "Draft");

    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Show: Past runs")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/runs?timeframe=past&status=draft");
  });

  it("removes a filter with its chip, still waiting for Apply", async () => {
    currentQuery = "timeframe=past";
    renderScreen();
    await screen.findByText("Sunday Long Run");

    await userEvent.click(screen.getByRole("button", { name: "Remove filter Show: Past runs" }));

    // The chip stays, dimmed, until the removal is applied.
    expect(screen.getByText("Show: Past runs")).toHaveClass("line-through");
    expect(pushMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/runs");
  });

  it("ignores values in the address that do not exist", async () => {
    currentQuery = "timeframe=nonsense&status=nonsense";
    renderScreen();

    await screen.findByText("Sunday Long Run");
    expect(listRunsMock).toHaveBeenCalledWith({ timeframe: "upcoming", status: "all", page: 1 });
  });
  it("shows the error and tries again", async () => {
    listRunsMock.mockRejectedValueOnce(new ApiError(500, "SERVER_ERROR", "The server is down."));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("The server is down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Sunday Long Run")).toBeInTheDocument();
  });

  it("shows a general message when the error is unknown", async () => {
    listRunsMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the runs.");
  });

  it("moves between pages through the address", async () => {
    listRunsMock.mockResolvedValue(listOf([sundayRun], 45));
    renderScreen();

    expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/runs?page=2");
  });

  it("reads the page from the address and steps back when it no longer exists", async () => {
    currentQuery = "page=2";
    listRunsMock.mockResolvedValue(listOf([sundayRun], 5));
    renderScreen();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/runs"));
    expect(listRunsMock).toHaveBeenCalledWith({ timeframe: "upcoming", status: "all", page: 2 });
  });
});
