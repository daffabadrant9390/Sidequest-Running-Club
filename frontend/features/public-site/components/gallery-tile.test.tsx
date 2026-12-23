import { render, screen } from "@testing-library/react";

import { buildGalleryItem } from "@/features/gallery/test-support/build-gallery-item";

import { GalleryTile } from "./gallery-tile";

describe("GalleryTile", () => {
  it("shows a photo with a description and its caption", () => {
    render(
      <GalleryTile item={buildGalleryItem({ altText: "Runners at GBK", caption: "Sunrise" })} />,
    );

    expect(screen.getByAltText("Runners at GBK")).toBeInTheDocument();
    expect(screen.getByText("Sunrise")).toBeInTheDocument();
  });

  it("describes a photo without alt text by its caption, or by its tag", () => {
    const { rerender } = render(
      <GalleryTile item={buildGalleryItem({ altText: null, caption: "Finish line" })} />,
    );
    expect(screen.getByAltText("Finish line")).toBeInTheDocument();

    rerender(
      <GalleryTile item={buildGalleryItem({ altText: null, caption: null, tag: "Event" })} />,
    );
    expect(screen.getByAltText("Event photo from a Sidequest run in Jakarta")).toBeInTheDocument();
  });

  it("leaves the caption out when asked to", () => {
    render(<GalleryTile item={buildGalleryItem({ caption: "Sunrise" })} showsCaption={false} />);

    expect(screen.queryByText("Sunrise")).not.toBeInTheDocument();
  });

  it("uses the smaller copies of a photo and sizes it from its width", () => {
    render(
      <GalleryTile
        item={buildGalleryItem({
          altText: "Runners",
          media: {
            id: "5e4d3c2b-1a0f-4e9d-8c8b-7a6f5e4d3c2b",
            mediaKind: "image",
            publicUrl: "https://media.example.test/a.webp",
            widthInPixels: 2400,
            smallerVersions: [
              { widthInPixels: 480, url: "https://media.example.test/a-480w.webp" },
              { widthInPixels: 960, url: "https://media.example.test/a-960w.webp" },
            ],
          },
        })}
        isPriority
      />,
    );

    expect(screen.getByAltText("Runners").getAttribute("srcset")).toContain("a-960w.webp");
  });

  it("shows a video with controls and a description", () => {
    render(
      <GalleryTile
        item={buildGalleryItem({
          altText: "Warm up",
          media: {
            id: "5e4d3c2b-1a0f-4e9d-8c8b-7a6f5e4d3c2b",
            mediaKind: "video",
            publicUrl: "https://media.example.test/v.mp4",
          },
        })}
      />,
    );

    const video = screen.getByLabelText("Warm up");
    expect(video.tagName).toBe("VIDEO");
    expect(video).toHaveAttribute("controls");
  });

  it("shows nothing when the item has no file", () => {
    const { container } = render(<GalleryTile item={buildGalleryItem({ media: null })} />);

    expect(container).toBeEmptyDOMElement();
  });
});
