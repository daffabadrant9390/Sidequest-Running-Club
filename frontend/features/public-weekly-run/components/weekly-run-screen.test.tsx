import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { Run } from "@/features/weekly-runs/api/run-schemas";
import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { ApiError } from "@/lib/api/api-error";

import { getNextPublishedRun } from "../api/public-weekly-run-api";
import { WeeklyRunScreen } from "./weekly-run-screen";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/public-weekly-run-api");

const getNextRunMock = jest.mocked(getNextPublishedRun);

function renderScreen(initialRun?: Run | null) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <WeeklyRunScreen {...(initialRun === undefined ? {} : { initialRun })} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("WeeklyRunScreen", () => {
  it("shows the run the server already read, without a loading message", () => {
    getNextRunMock.mockReturnValue(new Promise(() => {}));
    renderScreen(buildRun({ title: "Sunday Long Run" }));

    expect(screen.getByRole("heading", { level: 1, name: "Sunday Long Run" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows the planned-run note at once when the server found no run", () => {
    getNextRunMock.mockReturnValue(new Promise(() => {}));
    renderScreen(null);

    expect(screen.getByText("Next run is being planned")).toBeInTheDocument();
  });

  it("shows a loading message first", () => {
    getNextRunMock.mockReturnValue(new Promise(() => {}));
    renderScreen();

    expect(screen.getByRole("heading", { level: 1, name: "Weekly run" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading this week's run");
  });

  it("shows the run, its banner, its details and the form", async () => {
    getNextRunMock.mockResolvedValue(buildRun());
    renderScreen();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sunday Long Run" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sun, 27 Dec 2026 · 06:00 · Gelora Bung Karno, Gate 5"),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Banner of Sunday Long Run" })).toHaveAttribute(
      "src",
      "https://media.example.test/banner.webp",
    );
    expect(screen.getByRole("button", { name: "Count me in" })).toBeInTheDocument();
  });

  it("shows the run without a banner image when it has none", async () => {
    getNextRunMock.mockResolvedValue(buildRun({ banner: null }));
    renderScreen();

    await screen.findByRole("heading", { level: 1, name: "Sunday Long Run" });
    expect(screen.queryByRole("img", { name: /Banner/ })).not.toBeInTheDocument();
  });

  it("shows the closed panel for a run that is full", async () => {
    getNextRunMock.mockResolvedValue(
      buildRun({ registrationState: "full", capacity: 30, registeredCount: 30, spotsLeft: 0 }),
    );
    renderScreen();

    expect(await screen.findByText("Full · 30 / 30")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Count me in" })).not.toBeInTheDocument();
  });

  it("shows that the next run is being planned when none is published", async () => {
    getNextRunMock.mockResolvedValue(null);
    renderScreen();

    expect(
      await screen.findByRole("heading", { name: "Next run is being planned" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "A route being drawn, with a clock" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Follow @sidequestrunners/ })).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();
  });

  it("shows the error and tries again", async () => {
    getNextRunMock.mockRejectedValueOnce(
      new ApiError(0, "NETWORK_ERROR", "Cannot reach the server. Check your connection."),
    );
    getNextRunMock.mockResolvedValueOnce(buildRun());
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot reach the server");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sunday Long Run" }),
    ).toBeInTheDocument();
  });

  it("shows a general message when the error is unknown", async () => {
    getNextRunMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We could not load this week's run.",
    );
  });
});

describe("WeeklyRunScreen with a run from the server", () => {
  it("keeps showing the run when a later refresh fails", async () => {
    getNextRunMock.mockRejectedValue(new ApiError(500, "BROKEN", "Broken."));
    renderScreen(buildRun({ title: "Sunday Long Run" }));

    await waitFor(() => expect(getNextRunMock).toHaveBeenCalled());

    expect(screen.getByRole("heading", { level: 1, name: "Sunday Long Run" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the newer run once the refresh answers", async () => {
    getNextRunMock.mockResolvedValue(buildRun({ title: "Fresh Title" }));
    renderScreen(buildRun({ title: "Sunday Long Run" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Fresh Title" }),
    ).toBeInTheDocument();
  });
});
