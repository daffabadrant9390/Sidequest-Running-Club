import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { ImageWithPlaceholder } from "./image-with-placeholder";

const imageProps = { width: 160, height: 90, className: "aspect-video w-40" };

describe("ImageWithPlaceholder", () => {
  it("shimmers until the image has loaded, then stops", async () => {
    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get: () => false,
    });
    render(
      <ImageWithPlaceholder
        src="https://media.example.test/a.webp"
        alt="A run"
        width={100}
        height={100}
      />,
    );

    const image = screen.getByRole("img", { name: "A run" });
    expect(image).toHaveClass("skeleton");

    fireEvent.load(image);

    await waitFor(() => expect(image).not.toHaveClass("skeleton"));
  });

  it("shows the image while it loads fine", () => {
    render(
      <ImageWithPlaceholder src="https://media.example.test/a.webp" alt="Banner" {...imageProps} />,
    );

    expect(screen.getByAltText("Banner")).toHaveAttribute(
      "src",
      "https://media.example.test/a.webp",
    );
  });

  it("falls back to the full size file when a smaller copy is missing, then to the placeholder", () => {
    const responsiveSource = {
      fullUrl: "https://media.example.test/a.webp",
      fullWidthInPixels: 2400,
      smallerVersions: [{ widthInPixels: 480, url: "https://media.example.test/a-480w.webp" }],
    };
    render(
      <ImageWithPlaceholder
        src="https://media.example.test/a.webp"
        alt="Banner"
        {...imageProps}
        responsiveSource={responsiveSource}
      />,
    );

    // The smaller copy comes first, through the loader.
    expect(screen.getByAltText("Banner").getAttribute("src")).toContain("a-480w.webp");
    fireEvent.error(screen.getByAltText("Banner"));

    expect(screen.getByAltText("Banner")).toHaveAttribute(
      "src",
      "https://media.example.test/a.webp",
    );
    fireEvent.error(screen.getByAltText("Banner"));
    expect(screen.getByRole("img", { name: "Banner (could not be loaded)" })).toBeInTheDocument();
  });

  it("replaces a broken image with a placeholder that keeps the size classes", () => {
    render(
      <ImageWithPlaceholder src="https://media.example.test/a.webp" alt="Banner" {...imageProps} />,
    );

    fireEvent.error(screen.getByAltText("Banner"));

    expect(screen.queryByAltText("Banner")).not.toBeInTheDocument();
    const placeholder = screen.getByRole("img", { name: "Banner (could not be loaded)" });
    expect(placeholder).toHaveClass("aspect-video", "w-40", "bg-border/60");
  });

  it("explains the problem when asked to", () => {
    render(
      <ImageWithPlaceholder
        src="https://media.example.test/a.webp"
        alt="Banner"
        showMessage
        {...imageProps}
      />,
    );

    fireEvent.error(screen.getByAltText("Banner"));

    expect(screen.getByText("Image could not be loaded")).toBeInTheDocument();
  });

  it("hides the placeholder of a decorative image from screen readers", () => {
    const { container } = render(
      <ImageWithPlaceholder src="https://media.example.test/a.webp" alt="" {...imageProps} />,
    );

    fireEvent.error(container.querySelector("img") as HTMLImageElement);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("tries again when the address changes", () => {
    const { rerender } = render(
      <ImageWithPlaceholder src="https://media.example.test/a.webp" alt="Banner" {...imageProps} />,
    );
    fireEvent.error(screen.getByAltText("Banner"));

    rerender(
      <ImageWithPlaceholder src="https://media.example.test/b.webp" alt="Banner" {...imageProps} />,
    );

    expect(screen.getByAltText("Banner")).toHaveAttribute(
      "src",
      "https://media.example.test/b.webp",
    );
  });
});
