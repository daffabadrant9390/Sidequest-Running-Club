import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";
import { uploadMedia } from "@/features/media-uploads/api/media-upload-api";

import {
  createHeroSlide,
  deleteHeroSlide,
  listHeroSlides,
  updateHeroSlide,
} from "../api/hero-slide-api";
import { buildHeroSlide } from "../test-support/build-hero-slide";
import { HeroSlideEditScreen } from "./hero-slide-edit-screen";

const replaceMock = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: replaceMock }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/hero-slide-api");
jest.mock("@/features/media-uploads/api/media-upload-api");

const listMock = jest.mocked(listHeroSlides);
const createMock = jest.mocked(createHeroSlide);
const updateMock = jest.mocked(updateHeroSlide);
const deleteMock = jest.mocked(deleteHeroSlide);
const uploadMediaMock = jest.mocked(uploadMedia);

const SLIDE = buildHeroSlide();

function renderScreen(slideId: string | null) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <HeroSlideEditScreen slideId={slideId} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  listMock.mockResolvedValue({ slides: [SLIDE], totalCount: 1, shownCount: 1, hiddenCount: 0 });
});

describe("HeroSlideEditScreen", () => {
  it("creates a slide after the media is uploaded", async () => {
    uploadMediaMock.mockResolvedValue({ mediaAssetId: "m1", publicUrl: "https://x.test/a.webp" });
    createMock.mockResolvedValue(SLIDE);
    renderScreen(null);

    await userEvent.upload(
      screen.getByLabelText("Desktop media file"),
      new File(["x"], "a.png", { type: "image/png" }),
    );
    await screen.findByAltText("Preview of Desktop media");
    await userEvent.type(screen.getByLabelText("Headline"), "Run with us");
    await userEvent.type(screen.getByLabelText("Alt text"), "Runners");
    await userEvent.click(screen.getByRole("radio", { name: "Focus top left" }));
    await userEvent.click(screen.getByRole("button", { name: "Add slide" }));

    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith(
        expect.objectContaining({
          headline: "Run with us",
          desktopMediaId: "m1",
          focusX: 0,
          focusY: 0,
          active: true,
        }),
      ),
    );
    expect(toast.success).toHaveBeenCalled();
    expect(replaceMock).toHaveBeenCalledWith("/admin/hero-slides");
  });

  it("explains what is missing instead of saving", async () => {
    renderScreen(null);

    await userEvent.click(screen.getByRole("button", { name: "Add slide" }));

    expect(await screen.findByText("Enter a headline.")).toBeInTheDocument();
    expect(screen.getByText("Choose the picture or video for desktop.")).toBeInTheDocument();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("shows the saved values and saves changes", async () => {
    updateMock.mockResolvedValue(SLIDE);
    renderScreen(SLIDE.id);

    const headlineField = await screen.findByLabelText("Headline");
    expect(headlineField).toHaveValue("Run with us");
    await userEvent.clear(headlineField);
    await userEvent.type(headlineField, "Join the club");
    await userEvent.click(screen.getByRole("checkbox", { name: /Show on website/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save slide" }));

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith(
        SLIDE.id,
        expect.objectContaining({ headline: "Join the club", active: false }),
      ),
    );
    expect(toast.success).toHaveBeenCalledWith("Saved the slide.");
  });

  it("shows the server's message when saving fails", async () => {
    updateMock.mockRejectedValueOnce(new ApiError(422, "TOO_MANY_ACTIVE_HERO_SLIDES", "Too many."));
    updateMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen(SLIDE.id);

    await userEvent.click(await screen.findByRole("button", { name: "Save slide" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Too many."));
    await userEvent.click(screen.getByRole("button", { name: "Save slide" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("deletes a slide after the admin confirms", async () => {
    deleteMock.mockResolvedValue();
    renderScreen(SLIDE.id);

    await userEvent.click(await screen.findByRole("button", { name: "Delete slide" }));
    expect(deleteMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith(SLIDE.id));
    expect(replaceMock).toHaveBeenCalledWith("/admin/hero-slides");
  });

  it("keeps the dialog closed when the admin cancels, and reports a failed delete", async () => {
    deleteMock.mockRejectedValueOnce(new ApiError(500, "X", "Could not delete."));
    renderScreen(SLIDE.id);

    await userEvent.click(await screen.findByRole("button", { name: "Delete slide" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete slide" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not delete."));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("uses a general message when a delete fails for an unknown reason", async () => {
    deleteMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen(SLIDE.id);

    await userEvent.click(await screen.findByRole("button", { name: "Delete slide" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("says so when the slide does not exist", async () => {
    renderScreen("00000000-0000-4000-8000-000000000000");

    expect(await screen.findByRole("alert")).toHaveTextContent("This slide does not exist");
  });

  it("offers to try again when loading fails", async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    renderScreen(SLIDE.id);

    expect(await screen.findByRole("alert")).toHaveTextContent("Down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText("Headline")).toBeInTheDocument();
  });

  it("uses a general message when the load error is unknown", async () => {
    listMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen(SLIDE.id);

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load this slide.");
  });
});
