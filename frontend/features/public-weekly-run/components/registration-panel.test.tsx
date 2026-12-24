import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { buildRun } from "@/features/weekly-runs/test-support/build-run";

import { submitRegistration } from "../api/public-weekly-run-api";
import { RegistrationPanel } from "./registration-panel";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/public-weekly-run-api");

const submitMock = jest.mocked(submitRegistration);

function renderPanel(run = buildRun()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RegistrationPanel run={run} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  submitMock.mockResolvedValue({
    registration: {
      id: "3c2b1a90-7d4e-4f6a-8b1c-2d3e4f5a6b7c",
      fullName: "Budi Santoso",
      distance: "5K",
      paceGroup: "Easy",
    },
    wasAlreadyRegistered: false,
  });
});

describe("RegistrationPanel", () => {
  it("shows the form and the spots left while registration is open", () => {
    renderPanel(buildRun({ spotsLeft: 18 }));

    expect(screen.getByRole("heading", { name: "Join this run" })).toBeInTheDocument();
    expect(screen.getByText("18 spots left. Free. No membership needed.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Count me in" })).toBeInTheDocument();
  });

  it("says spot in the singular for the last one", () => {
    renderPanel(buildRun({ spotsLeft: 1 }));

    expect(screen.getByText("1 spot left. Free. No membership needed.")).toBeInTheDocument();
  });

  it("does not mention spots when the run has no capacity", () => {
    renderPanel(buildRun({ capacity: null, spotsLeft: null }));

    expect(screen.getByText("Free. No membership needed.")).toBeInTheDocument();
  });

  it("shows the closed panel instead of the form when the run is full", () => {
    renderPanel(
      buildRun({ registrationState: "full", capacity: 40, registeredCount: 40, spotsLeft: 0 }),
    );

    expect(screen.getByText("Full · 40 / 40")).toBeInTheDocument();
    expect(screen.getByText("Registration closed")).toBeInTheDocument();
    expect(screen.getByText(/All 40 spots for this run are taken/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Count me in" })).not.toBeInTheDocument();
  });

  it("shows the closed panel once the run has started", () => {
    renderPanel(buildRun({ registrationState: "started" }));

    expect(screen.getByText("Run has started")).toBeInTheDocument();
    expect(screen.getByText(/the form is closed/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();
  });

  it("shows the closed panel without a capacity badge when an admin closed registration", () => {
    renderPanel(buildRun({ registrationState: "closed-by-admin" }));

    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(screen.getByText(/Registration for this run is closed/)).toBeInTheDocument();
    expect(screen.queryByText(/Full ·/)).not.toBeInTheDocument();
  });

  it("points people to Instagram from the closed panel", () => {
    renderPanel(buildRun({ registrationState: "started" }));

    expect(screen.getByRole("link", { name: /Follow @sidequestrunners/ })).toHaveAttribute(
      "href",
      "https://www.instagram.com/sidequestrunners",
    );
  });

  it("thanks the runner after registering and lets another person register", async () => {
    renderPanel();
    await userEvent.type(screen.getByLabelText("Full name"), "Budi Santoso");
    await userEvent.type(screen.getByLabelText("Email"), "budi@example.test");
    await userEvent.type(screen.getByLabelText("WhatsApp number"), "812 3456 789");
    await userEvent.click(screen.getByRole("radio", { name: "5K" }));
    await userEvent.click(screen.getByRole("radio", { name: "Easy" }));
    await userEvent.click(screen.getByRole("radio", { name: "Yes, first time" }));

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    expect(await screen.findByText("You're in!")).toBeInTheDocument();
    expect(screen.getByText("See you at the titik kumpul, Budi Santoso.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Register another person" }));

    expect(screen.getByLabelText("Full name")).toHaveValue("");
  });

  it("tells the runner when they were already registered", async () => {
    submitMock.mockResolvedValue({
      registration: {
        id: "3c2b1a90-7d4e-4f6a-8b1c-2d3e4f5a6b7c",
        fullName: "Budi Santoso",
        distance: "5K",
        paceGroup: "Easy",
      },
      wasAlreadyRegistered: true,
    });
    renderPanel();
    await userEvent.type(screen.getByLabelText("Full name"), "Budi Santoso");
    await userEvent.type(screen.getByLabelText("Email"), "budi@example.test");
    await userEvent.type(screen.getByLabelText("WhatsApp number"), "812 3456 789");
    await userEvent.click(screen.getByRole("radio", { name: "5K" }));
    await userEvent.click(screen.getByRole("radio", { name: "Easy" }));
    await userEvent.click(screen.getByRole("radio", { name: "Yes, first time" }));

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    expect(await screen.findByText("Already in!")).toBeInTheDocument();
    await waitFor(() => expect(submitMock).toHaveBeenCalledTimes(1));
  });
});
