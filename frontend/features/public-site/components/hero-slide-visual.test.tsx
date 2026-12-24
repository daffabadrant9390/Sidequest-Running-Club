import { fireEvent, render } from "@testing-library/react";

import { buildHeroSlide } from "@/features/hero-slides/test-support/build-hero-slide";

import { HeroSlideVisual } from "./hero-slide-visual";

const IMAGE = {
  id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  mediaKind: "image" as const,
  publicUrl: "https://media.example.test/hero/a.webp",
};
const VIDEO = {
  id: "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e",
  mediaKind: "video" as const,
  publicUrl: "https://media.example.test/hero/a.mp4",
};

function mockWideScreen(isWide: boolean) {
  jest.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: query.includes("min-width") ? isWide : false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

afterEach(() => jest.restoreAllMocks());

describe("HeroSlideVisual", () => {
  it("shows nothing when the slide has no media", () => {
    const { container } = render(
      <HeroSlideVisual
        slide={buildHeroSlide({ desktopMedia: null, mobileMedia: null })}
        isActive
        isFirstSlide
        canAnimate
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("shows nothing for a slide that is not near the front yet", () => {
    const { container } = render(
      <HeroSlideVisual
        slide={buildHeroSlide()}
        isActive={false}
        isFirstSlide={false}
        canAnimate
        shouldLoad={false}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("shimmers behind the picture while it loads", () => {
    const { container } = render(
      <HeroSlideVisual slide={buildHeroSlide()} isActive isFirstSlide canAnimate />,
    );

    expect(container.querySelector(".skeleton")).toBeInTheDocument();
  });

  it("uses a picture with the description of the slide and the focus point", () => {
    const { container } = render(
      <HeroSlideVisual
        slide={buildHeroSlide({ focusX: 25, focusY: 75 })}
        isActive
        isFirstSlide
        canAnimate
      />,
    );

    const image = container.querySelector("picture img");
    expect(image).toHaveAttribute("alt", "Runners at sunrise");
    expect(image).toHaveStyle({ objectPosition: "25% 75%" });
    expect(container.querySelector("picture source")).toHaveAttribute(
      "media",
      "(min-width: 768px)",
    );
  });

  it("serves a smaller copy of the photo through the loader when copies exist", () => {
    const { container } = render(
      <HeroSlideVisual
        slide={buildHeroSlide({
          desktopMedia: {
            ...IMAGE,
            widthInPixels: 2400,
            smallerVersions: [
              { widthInPixels: 960, url: "https://media.example.test/hero/a-960w.webp" },
            ],
          },
          mobileMedia: IMAGE,
        })}
        isActive={false}
        isFirstSlide={false}
        canAnimate
      />,
    );

    expect(container.querySelector("picture source")?.getAttribute("srcset")).toContain(
      "a-960w.webp",
    );
  });

  it("plays the video that fits a wide screen, only on the active slide", () => {
    mockWideScreen(true);
    const slide = buildHeroSlide({
      desktopMedia: VIDEO,
      mobileMedia: {
        ...VIDEO,
        id: "3c4d5e6f-7a8b-4c9d-8e1f-2a3b4c5d6e7f",
        publicUrl: "https://media.example.test/hero/m.mp4",
      },
    });
    const { container, rerender } = render(
      <HeroSlideVisual slide={slide} isActive isFirstSlide canAnimate />,
    );

    const video = container.querySelector("video");
    expect(video).toHaveAttribute("src", "https://media.example.test/hero/a.mp4");
    expect(video).toHaveAttribute("aria-label", "Runners at sunrise");
    expect(video?.autoplay).toBe(true);

    rerender(<HeroSlideVisual slide={slide} isActive={false} isFirstSlide canAnimate />);
    expect(container.querySelector("video")).not.toBeInTheDocument();
  });

  it("plays the portrait video on a narrow screen and stays on the first frame for reduced motion", () => {
    mockWideScreen(false);
    const slide = buildHeroSlide({
      desktopMedia: VIDEO,
      mobileMedia: {
        ...VIDEO,
        id: "3c4d5e6f-7a8b-4c9d-8e1f-2a3b4c5d6e7f",
        publicUrl: "https://media.example.test/hero/m.mp4",
      },
    });
    const { container } = render(
      <HeroSlideVisual slide={slide} isActive isFirstSlide canAnimate={false} />,
    );

    const video = container.querySelector("video");
    expect(video).toHaveAttribute("src", "https://media.example.test/hero/m.mp4");
    expect(video?.autoplay).toBe(false);
  });

  it("shows nothing for a picture-and-video mix when the chosen side is a photo", () => {
    mockWideScreen(true);
    const { container } = render(
      <HeroSlideVisual
        slide={buildHeroSlide({ desktopMedia: IMAGE, mobileMedia: VIDEO })}
        isActive
        isFirstSlide
        canAnimate
      />,
    );

    expect(container.querySelector("video")).not.toBeInTheDocument();
  });

  it("falls back to the other media when one is missing and skips media without an address", () => {
    const { container, rerender } = render(
      <HeroSlideVisual
        slide={buildHeroSlide({ desktopMedia: null, mobileMedia: IMAGE })}
        isActive
        isFirstSlide
        canAnimate
      />,
    );
    expect(container.querySelector("picture img")).toBeInTheDocument();

    rerender(
      <HeroSlideVisual
        slide={buildHeroSlide({ desktopMedia: { ...IMAGE, publicUrl: null }, mobileMedia: null })}
        isActive
        isFirstSlide
        canAnimate
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("HeroSlideVisual with a missing smaller copy", () => {
  it("falls back to the full size file when a smaller copy cannot be loaded", () => {
    mockWideScreen(false);
    const slide = buildHeroSlide({
      mobileMedia: {
        ...IMAGE,
        widthInPixels: 2000,
        smallerVersions: [
          { widthInPixels: 640, url: "https://media.example.test/hero/a-640.webp" },
        ],
      },
      desktopMedia: IMAGE,
    });
    const { container } = render(
      <HeroSlideVisual slide={slide} isActive isFirstSlide canAnimate />,
    );
    const image = container.querySelector("img");
    expect(image?.getAttribute("srcset") ?? "").toContain("a-640.webp");

    fireEvent.error(image as HTMLImageElement);

    const fallbackImage = container.querySelector("img");
    expect(fallbackImage?.getAttribute("src")).toBe(IMAGE.publicUrl);
    expect(fallbackImage?.getAttribute("srcset") ?? "").not.toContain("a-640.webp");
  });
});
