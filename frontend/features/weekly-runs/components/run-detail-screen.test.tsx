import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { listRegistrations } from "@/features/run-registrations/api/registration-api";
import { ApiError } from "@/lib/api/api-error";

import { getRun } from "../api/weekly-runs-api";
import { buildRun } from "../test-support/build-run";
import { RunDetailScreen } from "./run-detail-screen";

jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/runs/run-1",
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/weekly-runs-api");
jest.mock("@/features/run-registrations/api/registration-api");

const getRunMock = jest.mocked(getRun);
const run = buildRun();

function renderScreen(initialTab: "details" | "registrations" = "details") {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RunDetailScreen runId={run.id} initialTab={initialTab} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  getRunMock.mockResolvedValue(run);
  jest.mocked(listRegistrations).mockResolvedValue({
    registrations: [],
    page: 1,
    pageSize: 50,
    totalCount: 0,
  });
});

describe("RunDetailScreen", () => {
  it("shows a link back to the list and a loading message", () => {
    renderScreen();

    expect(screen.getByRole("link", { name: "Weekly runs" })).toHaveAttribute(
      "href",
      "/admin/runs",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading the run");
  });

  it("shows the run with its badges, its actions and the details form", async () => {
    renderScreen();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sunday Long Run" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unpublish Sunday Long Run" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Duplicate Sunday Long Run" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Archive Sunday Long Run" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Registrations (12)" })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("Sunday Long Run");
  });

  it("opens on the registrations when asked to", async () => {
    renderScreen("registrations");

    expect(await screen.findByLabelText("Search registrations")).toBeInTheDocument();
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
  });

  it("switches between the two tabs", async () => {
    renderScreen();
    await screen.findByLabelText("Title");

    await userEvent.click(screen.getByRole("tab", { name: "Registrations (12)" }));
    expect(await screen.findByLabelText("Search registrations")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Details" }));
    expect(await screen.findByLabelText("Title")).toBeInTheDocument();
  });

  it("shows the error and tries again", async () => {
    getRunMock.mockRejectedValueOnce(
      new ApiError(404, "RUN_NOT_FOUND", "This run does not exist."),
    );
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("This run does not exist.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sunday Long Run" }),
    ).toBeInTheDocument();
  });

  it("shows a general message when the error is unknown", async () => {
    getRunMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load this run.");
  });
});
