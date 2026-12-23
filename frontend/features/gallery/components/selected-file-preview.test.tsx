import { render, screen, waitFor } from "@testing-library/react";

import { SelectedFilePreview } from "./selected-file-preview";

describe("SelectedFilePreview", () => {
  const createObjectURL = jest.fn(() => "blob:preview-1");
  const revokeObjectURL = jest.fn();

  beforeEach(() => {
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  it("shows a photo from the chosen file and frees it when removed", async () => {
    const { container, unmount } = render(
      <SelectedFilePreview file={new File(["x"], "run.jpg", { type: "image/jpeg" })} />,
    );

    await waitFor(() =>
      expect(container.querySelector("img")).toHaveAttribute("src", "blob:preview-1"),
    );
    unmount();

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview-1");
  });

  it("shows the first frame of a video", async () => {
    const { container } = render(
      <SelectedFilePreview file={new File(["x"], "run.mp4", { type: "video/mp4" })} />,
    );

    await waitFor(() =>
      expect(container.querySelector("video")).toHaveAttribute("src", "blob:preview-1#t=0.1"),
    );
  });

  it("shows a plain box for other files", async () => {
    const { container } = render(
      <SelectedFilePreview file={new File(["x"], "notes.pdf", { type: "application/pdf" })} />,
    );

    await waitFor(() => expect(container.querySelector("svg")).toBeInTheDocument());
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
