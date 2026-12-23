import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { getCurrentUser } from "@/features/authentication/api/authentication-api";
import { getOverview } from "@/features/overview/api/overview-api";
import type { Overview } from "@/features/overview/api/overview-schemas";
import { ApiError } from "@/lib/api/api-error";
import { buildRun } from "@/features/weekly-runs/test-support/build-run";

import { DashboardHome } from "./dashboard-home";

jest.mock("@/features/authentication/api/authentication-api");
jest.mock("@/features/overview/api/overview-api");

const getOverviewMock = jest.mocked(getOverview);

function buildOverview(overrides: Partial<Overview> = {}): Overview {
  return {
    nextRun: buildRun(),
    hasPublishedUpcomingRun: true,
    newMessageCount: 3,
    firstTimerCount: 2,
    latestSignUps: [
      {
        id: "7b6a5c4d-3e2f-4a1b-8c0d-9e8f7a6b5c4d",
        fullName: "Rani",
        isFirstTime: true,
        createdAt: "2026-12-20T03:00:00.000Z",
      },
      {
        id: "7b6a5c4d-3e2f-4a1b-8c0d-9e8f7a6b5c4e",
        fullName: "Budi",
        isFirstTime: false,
        createdAt: "2026-12-20T04:00:00.000Z",
      },
    ],
    activeHeroSlideCount: 4,
    ...overrides,
  };
}

function renderHome() {
  jest.mocked(getCurrentUser).mockResolvedValue({
    id: "0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11",
    email: "admin@example.test",
    displayName: "Dina",
    phoneNumber: null,
    role: "admin",
    mustChangePassword: false,
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DashboardHome />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  getOverviewMock.mockResolvedValue(buildOverview());
});

describe("DashboardHome", () => {
  it("greets the signed-in person", async () => {
    renderHome();

    expect(await screen.findByText("Signed in as Dina.")).toBeInTheDocument();
  });

  it("shows the next run with its spots, the counts and the latest sign-ups", async () => {
    renderHome();

    expect(await screen.findByRole("heading", { name: "Sunday Long Run" })).toBeInTheDocument();
    expect(screen.getByText("12 of 30 spots filled")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Spots filled" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
    expect(screen.getByText("New messages").nextSibling).toHaveTextContent("3");
    expect(screen.getByText("First timers").nextSibling).toHaveTextContent("2");
    expect(screen.getByText("Rani")).toBeInTheDocument();
    expect(screen.getByText("First time")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See the list" })).toHaveAttribute(
      "href",
      expect.stringContaining("?tab=registrations"),
    );
  });

  it("links to the quick actions", async () => {
    renderHome();

    expect(await screen.findByRole("link", { name: "New run" })).toHaveAttribute(
      "href",
      "/admin/runs/new",
    );
    expect(screen.getByRole("link", { name: "Upload to gallery" })).toHaveAttribute(
      "href",
      "/admin/gallery",
    );
    expect(screen.getByRole("link", { name: "Change hero slides" })).toHaveAttribute(
      "href",
      "/admin/hero-slides",
    );
    expect(screen.getByRole("link", { name: "Read messages" })).toHaveAttribute(
      "href",
      "/admin/messages",
    );
    expect(screen.getByRole("link", { name: "View website" })).toHaveAttribute("href", "/");
  });

  it("warns when no run is published for visitors", async () => {
    getOverviewMock.mockResolvedValue(
      buildOverview({ hasPublishedUpcomingRun: false, latestSignUps: [] }),
    );
    renderHome();

    expect(await screen.findByRole("alert")).toHaveTextContent("No run is published");
    expect(screen.getByText("No one has signed up yet.")).toBeInTheDocument();
  });

  it("handles a run without a limit and a screen without any run", async () => {
    getOverviewMock.mockResolvedValue(
      buildOverview({ nextRun: buildRun({ capacity: null, spotsLeft: null, banner: null }) }),
    );
    renderHome();

    expect(await screen.findByText("12 registered")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("explains when there is no upcoming run", async () => {
    getOverviewMock.mockResolvedValue(buildOverview({ nextRun: null }));
    renderHome();

    expect(await screen.findByText(/no upcoming run yet/)).toBeInTheDocument();
  });

  it("shows a banner picture when the run has one and caps the bar at 100 percent", async () => {
    getOverviewMock.mockResolvedValue(
      buildOverview({
        nextRun: buildRun({
          capacity: 10,
          registeredCount: 14,
          banner: {
            mediaAssetId: "m",
            publicUrl: "https://media.example.test/b.webp",
            widthInPixels: 1,
            heightInPixels: 1,
          },
        }),
      }),
    );
    renderHome();

    expect(await screen.findByAltText("Banner of Sunday Long Run")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  });

  it("offers to try again when loading fails", async () => {
    getOverviewMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    renderHome();

    expect(await screen.findByRole("alert")).toHaveTextContent("Down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Sunday Long Run" })).toBeInTheDocument();
  });

  it("uses a general message when the error is unknown", async () => {
    getOverviewMock.mockRejectedValueOnce(new Error("boom"));
    renderHome();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the overview.");
  });
});
