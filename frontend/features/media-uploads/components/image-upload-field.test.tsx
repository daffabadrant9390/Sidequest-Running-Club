import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/api-error";

import { uploadImage } from "../api/media-upload-api";
import { ImageUploadField } from "./image-upload-field";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));
jest.mock("../api/media-upload-api");

const uploadImageMock = jest.mocked(uploadImage);
const pngFile = new File(["image"], "banner.png", { type: "image/png" });
const uploaded = { mediaAssetId: "asset-1", publicUrl: "https://media.example.test/a.webp" };

function renderField(props: Partial<Parameters<typeof ImageUploadField>[0]> = {}) {
  const onChange = jest.fn();
  const onBusyChange = jest.fn();
  render(
    <ImageUploadField
      label="Banner"
      purpose="weekly-run-banner"
      runDate="2026-12-27"
      value={null}
      onChange={onChange}
      onBusyChange={onBusyChange}
      hint="Up to 10 MB."
      {...props}
    />,
  );
  return { onChange, onBusyChange };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("ImageUploadField", () => {
  it("offers to choose an image and shows the hint", () => {
    renderField();

    expect(screen.getByRole("button", { name: "Choose image" })).toBeInTheDocument();
    expect(screen.getByLabelText("Banner file")).toHaveAccessibleDescription("Up to 10 MB.");
  });

  it("uploads the chosen image and reports it", async () => {
    uploadImageMock.mockResolvedValue(uploaded);
    const { onChange, onBusyChange } = renderField();

    await userEvent.upload(screen.getByLabelText("Banner file"), pngFile);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(uploaded));
    expect(uploadImageMock).toHaveBeenCalledWith({
      purpose: "weekly-run-banner",
      file: pngFile,
      runDate: "2026-12-27",
    });
    expect(toast.success).toHaveBeenCalledWith("Banner uploaded.");
    expect(onBusyChange).toHaveBeenNthCalledWith(1, true);
    expect(onBusyChange).toHaveBeenLastCalledWith(false);
  });

  it("shows that it is uploading and blocks a second upload", async () => {
    let finish: (value: typeof uploaded) => void = () => undefined;
    uploadImageMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderField();

    await userEvent.upload(screen.getByLabelText("Banner file"), pngFile);

    expect(screen.getByRole("button", { name: "Uploading…" })).toBeDisabled();
    finish(uploaded);
    await waitFor(() => expect(screen.getByRole("button", { name: "Choose image" })).toBeEnabled());
  });

  it("refuses a file of the wrong kind before uploading", async () => {
    renderField();
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(
      screen.getByLabelText("Banner file"),
      new File(["x"], "photo.heic", { type: "image/heic" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Use a JPG, PNG or WebP image.");
    expect(toast.error).toHaveBeenCalledWith("Use a JPG, PNG or WebP image.");
    expect(uploadImageMock).not.toHaveBeenCalled();
  });

  it("shows the reason when the upload fails", async () => {
    uploadImageMock.mockRejectedValue(
      new ApiError(0, "UPLOAD_FAILED", "The image could not be sent."),
    );
    const { onChange } = renderField();

    await userEvent.upload(screen.getByLabelText("Banner file"), pngFile);

    expect(await screen.findByRole("alert")).toHaveTextContent("The image could not be sent.");
    expect(toast.error).toHaveBeenCalledWith("The image could not be sent.");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows a general message for an unknown failure", async () => {
    uploadImageMock.mockRejectedValue(new Error("boom"));
    renderField();

    await userEvent.upload(screen.getByLabelText("Banner file"), pngFile);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The upload failed. Please try again.",
    );
  });

  it("shows a preview and lets the person replace or remove the image", async () => {
    const { onChange } = renderField({ value: uploaded });

    expect(screen.getByAltText("Preview of Banner")).toHaveAttribute("src", uploaded.publicUrl);
    expect(screen.getByRole("button", { name: "Replace image" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Banner" }));

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("works without a busy callback", async () => {
    uploadImageMock.mockResolvedValue(uploaded);
    const onChange = jest.fn();
    render(
      <ImageUploadField
        label="Banner"
        purpose="weekly-run-banner"
        runDate="2026-12-27"
        value={null}
        onChange={onChange}
      />,
    );

    await userEvent.upload(screen.getByLabelText("Banner file"), pngFile);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(uploaded));
  });

  it("cannot be used before the date of the run is known, and says why", () => {
    renderField({ runDate: "" });

    expect(screen.getByRole("button", { name: "Choose image" })).toBeDisabled();
    expect(screen.getByLabelText("Banner file")).toBeDisabled();
    expect(screen.getByLabelText("Banner file")).toHaveAccessibleDescription(
      /Choose the date of the run first/,
    );
  });

  it("does nothing when the file choice is cancelled", async () => {
    renderField();
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(screen.getByLabelText("Banner file"), []);

    expect(uploadImageMock).not.toHaveBeenCalled();
  });
});
