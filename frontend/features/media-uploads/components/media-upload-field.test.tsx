import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { uploadMedia } from "../api/media-upload-api";
import { MediaUploadField, type UploadedMediaValue } from "./media-upload-field";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/media-upload-api");

const uploadMediaMock = jest.mocked(uploadMedia);
const heroFields = { imagePurpose: "hero-slide-image", videoPurpose: "hero-slide-video" } as const;

function renderField(
  props: { value?: UploadedMediaValue | null; onChange?: jest.Mock; isRemovable?: boolean } = {},
) {
  const onChange = props.onChange ?? jest.fn();
  const onBusyChange = jest.fn();
  render(
    <MediaUploadField
      label="Desktop media"
      accepted={heroFields}
      value={props.value ?? null}
      onChange={onChange}
      onBusyChange={onBusyChange}
      hint="16:9 works best."
      isRemovable={props.isRemovable ?? true}
      previewOverlay={<span>overlay</span>}
    />,
  );
  return { onChange, onBusyChange };
}

beforeEach(() => jest.clearAllMocks());

describe("MediaUploadField", () => {
  it("uploads a picture and reports the result", async () => {
    uploadMediaMock.mockResolvedValue({ mediaAssetId: "m1", publicUrl: "https://x.test/a.webp" });
    const { onChange, onBusyChange } = renderField();

    await userEvent.upload(
      screen.getByLabelText("Desktop media file"),
      new File(["x"], "a.png", { type: "image/png" }),
    );

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        mediaAssetId: "m1",
        publicUrl: "https://x.test/a.webp",
        isVideo: false,
      }),
    );
    expect(uploadMediaMock).toHaveBeenCalledWith(
      expect.objectContaining({ purpose: "hero-slide-image" }),
    );
    expect(onBusyChange).toHaveBeenCalledWith(true);
    expect(onBusyChange).toHaveBeenLastCalledWith(false);
    expect(toast.success).toHaveBeenCalled();
  });

  it("marks a video upload as a video", async () => {
    uploadMediaMock.mockResolvedValue({ mediaAssetId: "m2", publicUrl: "https://x.test/a.mp4" });
    const { onChange } = renderField();

    await userEvent.upload(
      screen.getByLabelText("Desktop media file"),
      new File(["x"], "a.mp4", { type: "video/mp4" }),
    );

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ isVideo: true })),
    );
  });

  it("shows why a file is refused without uploading it", async () => {
    renderField();

    await userEvent.upload(
      screen.getByLabelText("Desktop media file"),
      new File(["x"], "a.gif", { type: "image/gif" }),
      { applyAccept: false },
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Use a JPG, PNG or WebP picture");
    expect(uploadMediaMock).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });

  it("shows the message of a failed upload", async () => {
    uploadMediaMock.mockRejectedValue(new ApiError(500, "UPLOAD_FAILED", "Storage said no."));
    renderField();

    await userEvent.upload(
      screen.getByLabelText("Desktop media file"),
      new File(["x"], "a.png", { type: "image/png" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Storage said no.");
  });

  it("uses a general message when the failure is unknown", async () => {
    uploadMediaMock.mockRejectedValue(new Error("boom"));
    renderField();

    await userEvent.upload(
      screen.getByLabelText("Desktop media file"),
      new File(["x"], "a.png", { type: "image/png" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("The upload failed");
  });

  it("previews a picture or a video and can remove it", async () => {
    const { onChange } = renderField({
      value: { mediaAssetId: "m1", publicUrl: "https://x.test/a.webp", isVideo: false },
    });

    expect(screen.getByText("overlay")).toBeInTheDocument();
    expect(screen.getByAltText("Preview of Desktop media")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Desktop media" }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("plays a video preview and hides Remove when it is required", () => {
    renderField({
      value: { mediaAssetId: "m2", publicUrl: "https://x.test/a.mp4", isVideo: true },
      isRemovable: false,
    });

    expect(screen.getByLabelText("Preview of Desktop media").tagName).toBe("VIDEO");
    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Replace file" })).toBeInTheDocument();
  });
});
