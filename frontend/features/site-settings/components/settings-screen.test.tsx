import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { getSiteSettings, updateSiteSettings } from "../api/site-settings-api";
import type { SiteSettings } from "../api/site-settings-schemas";
import { SettingsScreen } from "./settings-screen";

jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: jest.fn() }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/site-settings-api");

const getSiteSettingsMock = jest.mocked(getSiteSettings);
const updateSiteSettingsMock = jest.mocked(updateSiteSettings);

const savedSettings: SiteSettings = {
  contactEmail: "hello@sidequest.id",
  whatsappNumber: null,
  whatsappChannelUrl: null,
  instagramHandle: "sidequestrunners",
  threadsHandle: null,
  stravaClubUrl: null,
  footerLine: null,
};

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <SettingsScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  getSiteSettingsMock.mockResolvedValue(savedSettings);
});

describe("SettingsScreen", () => {
  it("shows the saved values with a hint about where each one appears", async () => {
    renderScreen();

    expect(await screen.findByLabelText("Contact email")).toHaveValue("hello@sidequest.id");
    expect(screen.getByLabelText("Instagram")).toHaveValue("sidequestrunners");
    expect(screen.getByText(/Shown on the Contact page and in the footer/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("saves the changes and tells the admin", async () => {
    updateSiteSettingsMock.mockResolvedValue({ ...savedSettings, footerLine: "Just run." });
    renderScreen();

    await userEvent.type(await screen.findByLabelText("Footer line"), "Just run.");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(updateSiteSettingsMock).toHaveBeenCalledWith({
        ...savedSettings,
        footerLine: "Just run.",
      }),
    );
    expect(toast.success).toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled(),
    );
  });

  it("shows validation messages and does not save wrong values", async () => {
    renderScreen();

    const emailField = await screen.findByLabelText("Contact email");
    await userEvent.clear(emailField);
    await userEvent.type(emailField, "nope");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText(/Enter a valid email address/)).toBeInTheDocument();
    expect(updateSiteSettingsMock).not.toHaveBeenCalled();
  });

  it("shows the server's message when saving fails", async () => {
    updateSiteSettingsMock.mockRejectedValue(new ApiError(422, "VALIDATION_FAILED", "Too long."));
    renderScreen();

    await userEvent.type(await screen.findByLabelText("Footer line"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Too long."));
  });

  it("uses a general message when saving fails for an unknown reason", async () => {
    updateSiteSettingsMock.mockRejectedValue(new Error("boom"));
    renderScreen();

    await userEvent.type(await screen.findByLabelText("Footer line"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("offers to try again when the settings cannot be loaded", async () => {
    getSiteSettingsMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("Down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText("Contact email")).toBeInTheDocument();
  });

  it("uses a general message when the load error is unknown", async () => {
    getSiteSettingsMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the settings.");
  });

  it("includes the change password form", async () => {
    renderScreen();

    expect(await screen.findByRole("heading", { name: "Change password" })).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toBeInTheDocument();
  });
});
