import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { chooseListOption } from "@/components/ui/test-support/choose-form-options";
import { ApiError } from "@/lib/api/api-error";

import { submitRegistration } from "../api/public-weekly-run-api";
import { NEXT_PUBLISHED_RUN_QUERY_KEY } from "../hooks/use-next-published-run";
import { RegistrationForm } from "./registration-form";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/public-weekly-run-api");

const submitMock = jest.mocked(submitRegistration);
const RECEIPT = {
  registration: {
    id: "3c2b1a90-7d4e-4f6a-8b1c-2d3e4f5a6b7c",
    fullName: "Budi Santoso",
    distance: "5K",
    paceGroup: "Easy",
  },
  wasAlreadyRegistered: false,
};

function renderForm(run = buildRun()) {
  const onRegistered = jest.fn();
  const queryClient = new QueryClient();
  const invalidateQueries = jest.spyOn(queryClient, "invalidateQueries");
  render(
    <QueryClientProvider client={queryClient}>
      <RegistrationForm run={run} onRegistered={onRegistered} />
    </QueryClientProvider>,
  );
  return { onRegistered, invalidateQueries };
}

async function fillValidAnswers() {
  await userEvent.type(screen.getByLabelText("Full name"), "Budi Santoso");
  await userEvent.type(screen.getByLabelText("Email"), "Budi@Example.test");
  await userEvent.type(screen.getByLabelText("WhatsApp number"), "812 3456 7890");
  await userEvent.click(screen.getByRole("radio", { name: "5K" }));
  await userEvent.click(screen.getByRole("radio", { name: "Easy" }));
  await userEvent.click(screen.getByRole("radio", { name: "Yes, first time" }));
}

beforeEach(() => {
  jest.clearAllMocks();
  submitMock.mockResolvedValue(RECEIPT);
});

describe("RegistrationForm", () => {
  it("shows what is missing and sends nothing when the form is empty", async () => {
    renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    expect(await screen.findByText("Enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Enter your email.")).toBeInTheDocument();
    expect(screen.getByText("Enter your WhatsApp number.")).toBeInTheDocument();
    expect(screen.getByText("Choose a distance.")).toBeInTheDocument();
    expect(screen.getByText("Choose a pace group.")).toBeInTheDocument();
    expect(screen.getByText("Tell us if this is your first time.")).toBeInTheDocument();
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("refuses a number that is not valid for the chosen country, and an email without an @", async () => {
    renderForm();
    await fillValidAnswers();
    await userEvent.clear(screen.getByLabelText("Email"));
    await userEvent.type(screen.getByLabelText("Email"), "budi");
    await userEvent.clear(screen.getByLabelText("WhatsApp number"));
    await userEvent.type(screen.getByLabelText("WhatsApp number"), "123");

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    expect(await screen.findByText(/Enter a valid WhatsApp number/)).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid email/)).toBeInTheDocument();
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("asks for the username without an @ sign and accepts a number from another country", async () => {
    renderForm();

    expect(screen.getByLabelText("Instagram username (optional)")).toHaveAttribute(
      "placeholder",
      "sidequestrunners",
    );
    await fillValidAnswers();
    await userEvent.clear(screen.getByLabelText("WhatsApp number"));
    await chooseListOption(screen.getByLabelText("WhatsApp number: country"), /^Singapore/);
    await userEvent.type(screen.getByLabelText("WhatsApp number"), "9123 4567");
    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() =>
      expect(submitMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ whatsappNumber: "+6591234567", email: "budi@example.test" }),
      ),
    );
  });

  it("sends the answers, thanks the runner and refreshes the run", async () => {
    const run = buildRun();
    const { onRegistered, invalidateQueries } = renderForm(run);
    await fillValidAnswers();
    await userEvent.type(screen.getByLabelText("Instagram username (optional)"), "budi.runs");

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() =>
      expect(submitMock).toHaveBeenCalledWith(run.id, {
        fullName: "Budi Santoso",
        email: "budi@example.test",
        whatsappNumber: "+6281234567890",
        instagramHandle: "budi.runs",
        distance: "5K",
        paceGroup: "Easy",
        isFirstTime: true,
        note: null,
      }),
    );
    expect(onRegistered).toHaveBeenCalledWith({
      fullName: "Budi Santoso",
      wasAlreadyRegistered: false,
    });
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("You are in"));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: NEXT_PUBLISHED_RUN_QUERY_KEY });
  });

  it("tells the runner they are already registered, without a second sign-up", async () => {
    submitMock.mockResolvedValue({ ...RECEIPT, wasAlreadyRegistered: true });
    renderForm();
    await fillValidAnswers();

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() =>
      expect(toast.info).toHaveBeenCalledWith(expect.stringContaining("already registered")),
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("says so when the number was already registered", async () => {
    submitMock.mockResolvedValue({ ...RECEIPT, wasAlreadyRegistered: true });
    const { onRegistered } = renderForm();
    await fillValidAnswers();

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() =>
      expect(onRegistered).toHaveBeenCalledWith({
        fullName: "Budi Santoso",
        wasAlreadyRegistered: true,
      }),
    );
    expect(toast.info).toHaveBeenCalledWith(expect.stringContaining("already registered"));
  });

  it("shows the server message and refreshes the run when registration has just closed", async () => {
    submitMock.mockRejectedValue(new ApiError(409, "RUN_FULL", "This run is full."));
    const { onRegistered, invalidateQueries } = renderForm();
    await fillValidAnswers();

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("This run is full."));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: NEXT_PUBLISHED_RUN_QUERY_KEY });
    expect(onRegistered).not.toHaveBeenCalled();
  });

  it("shows a general message for an unknown failure and keeps the form", async () => {
    submitMock.mockRejectedValue(new Error("offline"));
    const { invalidateQueries } = renderForm();
    await fillValidAnswers();

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
    expect(invalidateQueries).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Count me in" })).toBeEnabled();
  });

  it("does not refresh the run for an error that is not about closing", async () => {
    submitMock.mockRejectedValue(new ApiError(429, "RATE_LIMITED", "Too many tries."));
    const { invalidateQueries } = renderForm();
    await fillValidAnswers();

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Too many tries."));
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it("leaves out distance and pace questions that the run does not offer", async () => {
    const run = buildRun({ distanceOptions: [], paceGroups: [] });
    renderForm(run);

    expect(screen.queryByRole("radiogroup", { name: "Distance" })).not.toBeInTheDocument();
    expect(screen.queryByRole("radiogroup", { name: "Pace group" })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Full name"), "Sari");
    await userEvent.type(screen.getByLabelText("Email"), "sari@example.test");
    await userEvent.type(screen.getByLabelText("WhatsApp number"), "812 3456 789");
    await userEvent.click(screen.getByRole("radio", { name: "I've run with you" }));
    await userEvent.type(
      screen.getByLabelText("Anything we should know? (optional)"),
      "Bringing a friend",
    );

    await userEvent.click(screen.getByRole("button", { name: "Count me in" }));

    await waitFor(() =>
      expect(submitMock).toHaveBeenCalledWith(
        run.id,
        expect.objectContaining({
          distance: null,
          paceGroup: null,
          isFirstTime: false,
          note: "Bringing a friend",
        }),
      ),
    );
  });
});
