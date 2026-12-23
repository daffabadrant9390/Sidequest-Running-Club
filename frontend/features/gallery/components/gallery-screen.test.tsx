import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { uploadMedia } from "@/features/media-uploads/api/media-upload-api";
import { chooseListOption } from "@/components/ui/test-support/choose-form-options";
import { ApiError } from "@/lib/api/api-error";

import {
  createGalleryItem,
  deleteGalleryItem,
  listGalleryItems,
  updateGalleryItem,
} from "../api/gallery-api";
import { buildGalleryItem, buildGalleryList } from "../test-support/build-gallery-item";
import { GalleryScreen } from "./gallery-screen";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
const pushMock = jest.fn();
const replaceMock = jest.fn();
let currentQuery = "";
jest.mock("next/navigation", () => ({
  usePathname: () => "/admin/gallery",
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(currentQuery),
}));
jest.mock("../api/gallery-api", () => ({
  ...jest.requireActual("../api/gallery-api"),
  listGalleryItems: jest.fn(),
  createGalleryItem: jest.fn(),
  updateGalleryItem: jest.fn(),
  deleteGalleryItem: jest.fn(),
}));
jest.mock("@/features/media-uploads/api/media-upload-api");

const listMock = jest.mocked(listGalleryItems);
const createMock = jest.mocked(createGalleryItem);
const updateMock = jest.mocked(updateGalleryItem);
const deleteMock = jest.mocked(deleteGalleryItem);
const uploadMediaMock = jest.mocked(uploadMedia);

const PHOTO = buildGalleryItem();
const VIDEO = buildGalleryItem({
  id: "4d3c2b1a-0f9e-4d8c-8b7a-6f5e4d3c2b02",
  caption: null,
  tag: "Shoot",
  published: false,
  media: { id: "vid", mediaKind: "video", publicUrl: "https://x.test/v.mp4" },
});

function renderScreen() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <GalleryScreen />
    </QueryClientProvider>,
  );
}

function pngFile(name = "a.png") {
  return new File(["x"], name, { type: "image/png" });
}

beforeEach(() => {
  Object.assign(URL, { createObjectURL: () => "blob:preview", revokeObjectURL: () => undefined });
  jest.clearAllMocks();
  currentQuery = "";
  listMock.mockResolvedValue(
    buildGalleryList([PHOTO, VIDEO], {
      tags: [
        { tag: "Long Run", itemCount: 1 },
        { tag: "Shoot", itemCount: 1 },
      ],
      photoCount: 1,
      videoCount: 1,
    }),
  );
});

describe("GalleryScreen", () => {
  it("shows the counts, the items and what is hidden", async () => {
    renderScreen();

    expect(await screen.findByText("2 items · 1 photo, 1 video")).toBeInTheDocument();
    expect(screen.getByText("Sunrise at GBK")).toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
    expect(screen.getByLabelText("Preview of Shoot").tagName).toBe("VIDEO");
  });

  it("links to the arrange screen", async () => {
    renderScreen();

    expect(await screen.findByRole("link", { name: "Arrange" })).toHaveAttribute(
      "href",
      "/admin/gallery/arrange",
    );
  });

  it("loads a smaller copy of a photo that has one", async () => {
    listMock.mockResolvedValue(
      buildGalleryList([
        buildGalleryItem({
          media: {
            id: "5e4d3c2b-1a0f-4e9d-8c8b-7a6f5e4d3c2b",
            mediaKind: "image",
            publicUrl: "https://media.example.test/gallery/a.webp",
            widthInPixels: 2400,
            smallerVersions: [
              { widthInPixels: 480, url: "https://media.example.test/gallery/a-480w.webp" },
            ],
          },
        }),
      ]),
    );
    renderScreen();

    const photo = await screen.findByAltText("Sunrise at GBK");
    expect(photo.getAttribute("srcset") ?? "").toContain("a-480w.webp");
  });

  it("tells the admin which items the website shows", async () => {
    renderScreen();

    expect(await screen.findByText("Shown on website")).toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
  });

  it("lists with the filters found in the address and shows them as chips", async () => {
    currentQuery = "tag=Shoot&visibility=hidden";
    renderScreen();

    await screen.findByText("Sunrise at GBK");
    expect(listMock).toHaveBeenCalledWith({ tag: "Shoot", visibility: "hidden", page: 1 });
    expect(screen.getByText("Tag: Shoot")).toBeInTheDocument();
    expect(screen.getByText("Visibility: Hidden")).toBeInTheDocument();
    expect(screen.getByText("2 applied")).toBeInTheDocument();
  });

  it("changes nothing until the admin applies the filters", async () => {
    renderScreen();

    await chooseListOption(await screen.findByLabelText("Tag"), /^Shoot/);
    await chooseListOption(screen.getByLabelText("Website visibility"), /^Hidden \(1\)/);

    expect(screen.queryByText("Tag: Shoot")).not.toBeInTheDocument();
    expect(screen.getByText("Not applied yet")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
    expect(listMock).toHaveBeenLastCalledWith({ tag: "", visibility: "all", page: 1 });

    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/gallery?tag=Shoot&visibility=hidden");
  });

  it("finds a tag by typing", async () => {
    renderScreen();

    await userEvent.click(await screen.findByLabelText("Tag"));
    await userEvent.type(screen.getByRole("combobox", { name: "Search tags…" }), "sho");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.click(screen.getByRole("option", { name: /Shoot/ }));

    expect(screen.getByLabelText("Tag")).toHaveTextContent("Shoot");
  });

  it("removes a filter with its chip, and applies that only on request", async () => {
    currentQuery = "tag=Shoot&visibility=hidden";
    renderScreen();
    await screen.findByText("Sunrise at GBK");

    await userEvent.click(screen.getByRole("button", { name: "Remove filter Tag: Shoot" }));

    expect(screen.getByText("Tag: Shoot")).toHaveClass("line-through");
    expect(screen.getByText("Visibility: Hidden")).not.toHaveClass("line-through");
    expect(pushMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/gallery?visibility=hidden");
  });

  it("clears every chip with the Clear button", async () => {
    currentQuery = "tag=Shoot&visibility=hidden";
    renderScreen();
    await screen.findByText("Sunrise at GBK");

    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByText("Tag: Shoot")).toHaveClass("line-through");
    expect(screen.getByText("Visibility: Hidden")).toHaveClass("line-through");

    await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(pushMock).toHaveBeenCalledWith("/admin/gallery");
  });

  it("says when no item matches the filters", async () => {
    currentQuery = "visibility=hidden";
    listMock.mockResolvedValue(buildGalleryList([], { shownCount: 1, hiddenCount: 1 }));
    renderScreen();

    expect(await screen.findByText("No items match these filters.")).toBeInTheDocument();
  });

  it("ignores a visibility in the address that does not exist", async () => {
    currentQuery = "visibility=nonsense";
    renderScreen();

    await screen.findByText("Sunrise at GBK");
    expect(listMock).toHaveBeenCalledWith({ tag: "", visibility: "all", page: 1 });
  });

  it("removes a tag from the address when no item carries it any more", async () => {
    currentQuery = "tag=Gone";
    listMock.mockResolvedValue(buildGalleryList([PHOTO]));
    renderScreen();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/gallery"));
  });

  it("steps back to the last page when the page in the address no longer exists", async () => {
    currentQuery = "page=5";
    renderScreen();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/admin/gallery"));
  });

  it("puts the page in the address", async () => {
    listMock.mockResolvedValue(buildGalleryList([PHOTO], { totalCount: 50 }));
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Next" }));

    expect(pushMock).toHaveBeenCalledWith("/admin/gallery?page=2");
  });

  it("explains an empty gallery", async () => {
    listMock.mockResolvedValue(buildGalleryList([], { tags: [] }));
    renderScreen();

    expect(await screen.findByText(/The gallery is empty/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Filters/ })).not.toBeInTheDocument();
  });

  it("edits an item", async () => {
    updateMock.mockResolvedValue(PHOTO);
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Edit Sunrise at GBK" }));
    const dialog = screen.getByRole("dialog");
    const captionField = within(dialog).getByLabelText("Caption");
    await userEvent.clear(captionField);
    await userEvent.type(captionField, "New caption");
    await userEvent.click(within(dialog).getByRole("radio", { name: "Event" }));
    await userEvent.click(within(dialog).getByRole("checkbox", { name: /Show on website/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith(PHOTO.id, {
        caption: "New caption",
        altText: null,
        tag: "Event",
        published: false,
      }),
    );
    expect(toast.success).toHaveBeenCalledWith("Saved the changes.");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("accepts a brand new tag and reports a failed save", async () => {
    updateMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    updateMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Edit Sunrise at GBK" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Or type a new tag"), "Charity Run");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Down."));
    expect(updateMock).toHaveBeenCalledWith(
      PHOTO.id,
      expect.objectContaining({ tag: "Charity Run" }),
    );

    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("does not save without a tag", async () => {
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Edit Sunrise at GBK" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Or type a new tag"), "x");
    await userEvent.clear(within(dialog).getByLabelText("Or type a new tag"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await within(dialog).findByText("Choose a tag or type a new one.")).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("deletes an item after the admin confirms", async () => {
    deleteMock.mockResolvedValue();
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Delete Sunrise at GBK" }));
    expect(deleteMock).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }),
    );

    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith(PHOTO.id));
    expect(toast.success).toHaveBeenCalledWith("Deleted from the gallery.");
  });

  it("reports a failed delete", async () => {
    deleteMock.mockRejectedValueOnce(new ApiError(500, "X", "Could not delete."));
    deleteMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Delete Sunrise at GBK" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }),
    );
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not delete."));

    await userEvent.click(screen.getByRole("button", { name: "Delete Sunrise at GBK" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }),
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Something went wrong. Please try again."),
    );
  });

  it("cancels a delete without removing anything", async () => {
    renderScreen();

    await userEvent.click(await screen.findByRole("button", { name: "Delete Sunrise at GBK" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(deleteMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("offers to try again when loading fails", async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, "X", "Down."));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("Down.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Sunrise at GBK")).toBeInTheDocument();
  });

  it("uses a general message when the load error is unknown", async () => {
    listMock.mockRejectedValueOnce(new Error("boom"));
    renderScreen();

    expect(await screen.findByRole("alert")).toHaveTextContent("We could not load the gallery.");
  });
});

describe("GalleryUploadDialog", () => {
  async function openDialog() {
    renderScreen();
    await userEvent.click(await screen.findByRole("button", { name: "Upload" }));
    return screen.getByRole("dialog");
  }

  it("uploads every chosen file with the chosen tag", async () => {
    uploadMediaMock
      .mockResolvedValueOnce({ mediaAssetId: "m1", publicUrl: "u1" })
      .mockResolvedValueOnce({ mediaAssetId: "m2", publicUrl: "u2" });
    createMock.mockResolvedValue(PHOTO);
    const dialog = await openDialog();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Event" }));
    await userEvent.upload(within(dialog).getByLabelText("Files to upload"), [
      pngFile("a.png"),
      new File(["x"], "b.mp4", { type: "video/mp4" }),
    ]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Upload" }));

    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(2));
    expect(uploadMediaMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ purpose: "gallery-photo" }),
    );
    expect(uploadMediaMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ purpose: "gallery-video" }),
    );
    expect(createMock).toHaveBeenCalledWith({ mediaId: "m1", tag: "Event" });
    expect(toast.success).toHaveBeenCalledWith("Added 2 files to the gallery.");
    expect(within(dialog).getAllByText("Done", { selector: "p" })).toHaveLength(2);
  });

  it("asks for a tag before uploading", async () => {
    const dialog = await openDialog();

    await userEvent.upload(within(dialog).getByLabelText("Files to upload"), pngFile());
    await userEvent.click(within(dialog).getByRole("button", { name: "Upload" }));

    expect(await within(dialog).findByText("Choose a tag or type a new one.")).toBeInTheDocument();
    expect(uploadMediaMock).not.toHaveBeenCalled();
  });

  it("marks files that cannot be used and never retries them", async () => {
    const dialog = await openDialog();

    await userEvent.upload(
      within(dialog).getByLabelText("Files to upload"),
      new File(["x"], "doc.gif", { type: "image/gif" }),
      { applyAccept: false },
    );

    expect(within(dialog).getByText(/Use a JPG, PNG or WebP/)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Upload" })).toBeDisabled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove doc.gif" }));
    expect(within(dialog).queryByText("doc.gif")).not.toBeInTheDocument();
  });

  it("keeps going when one file fails and lets the admin retry it", async () => {
    uploadMediaMock
      .mockResolvedValueOnce({ mediaAssetId: "m1", publicUrl: "u1" })
      .mockRejectedValueOnce(new ApiError(500, "X", "Storage said no."))
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ mediaAssetId: "m3", publicUrl: "u3" });
    createMock.mockResolvedValue(PHOTO);
    const dialog = await openDialog();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Event" }));
    await userEvent.upload(within(dialog).getByLabelText("Files to upload"), [
      pngFile("a.png"),
      pngFile("b.png"),
      pngFile("c.png"),
    ]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Upload" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("2 files could not be uploaded."));
    expect(within(dialog).getByText("Storage said no.")).toBeInTheDocument();
    expect(within(dialog).getByText("The upload failed. Please try again.")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Added 1 file to the gallery.");

    await userEvent.click(within(dialog).getByRole("button", { name: "Retry failed" }));
    await waitFor(() => expect(uploadMediaMock).toHaveBeenCalledTimes(5));
  });

  it("stops after the current file when the admin asks", async () => {
    let finishFirstUpload: (value: { mediaAssetId: string; publicUrl: string }) => void = () => {};
    uploadMediaMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finishFirstUpload = resolve;
      }),
    );
    createMock.mockResolvedValue(PHOTO);
    const dialog = await openDialog();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Event" }));
    await userEvent.upload(within(dialog).getByLabelText("Files to upload"), [
      pngFile("a.png"),
      pngFile("b.png"),
    ]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Upload" }));
    await userEvent.click(
      await within(dialog).findByRole("button", { name: "Stop after this file" }),
    );
    finishFirstUpload({ mediaAssetId: "m1", publicUrl: "u1" });

    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(uploadMediaMock).toHaveBeenCalledTimes(1);
    expect(await within(dialog).findByText("Waiting")).toBeInTheDocument();
  });

  it("allows at most 20 files", async () => {
    const dialog = await openDialog();
    const manyFiles = Array.from({ length: 21 }, (_, index) => pngFile(`p${index}.png`));

    await userEvent.upload(within(dialog).getByLabelText("Files to upload"), manyFiles);

    expect(toast.error).toHaveBeenCalledWith("You can upload up to 20 files at a time.");
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(20);
    expect(within(dialog).getByRole("button", { name: "Choose files" })).toBeDisabled();
  });

  it("closes with Cancel", async () => {
    const dialog = await openDialog();

    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says Done after everything was uploaded", async () => {
    uploadMediaMock.mockResolvedValue({ mediaAssetId: "m1", publicUrl: "u1" });
    createMock.mockResolvedValue(PHOTO);
    const dialog = await openDialog();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Event" }));
    await userEvent.upload(within(dialog).getByLabelText("Files to upload"), pngFile());
    await userEvent.click(within(dialog).getByRole("button", { name: "Upload" }));

    expect(await within(dialog).findByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Added 1 file to the gallery.");
  });
});
