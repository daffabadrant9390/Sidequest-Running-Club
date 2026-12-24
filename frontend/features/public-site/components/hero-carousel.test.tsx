import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { buildHeroSlide } from "@/features/hero-slides/test-support/build-hero-slide";

import { HeroCarousel } from "./hero-carousel";

const SLIDES = [
  buildHeroSlide({ id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c61", headline: "First headline" }),
  buildHeroSlide({
    id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c62",
    headline: "Second headline",
    buttonLabel: "Follow us",
    buttonUrl: "https://instagram.example.test/sidequest",
  }),
  buildHeroSlide({
    id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c63",
    headline: "Third headline",
    subtitle: null,
    buttonLabel: null,
    buttonUrl: null,
  }),
];

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function activeHeadline() {
  const activeSlide = document.querySelector(
    '[aria-roledescription="slide"]:not([aria-hidden="true"])',
  );
  return activeSlide?.querySelector("p")?.textContent;
}

describe("HeroCarousel", () => {
  it("has every headline in the page and shows only the first slide", () => {
    render(<HeroCarousel slides={SLIDES} />);

    expect(screen.getAllByText(/headline/, { exact: false })).toHaveLength(3);
    expect(activeHeadline()).toBe("First headline");
    expect(screen.getByRole("link", { name: "Join the run" })).toHaveAttribute(
      "href",
      "/weekly-run",
    );
  });

  it("downloads a picture only for the slide on screen and the next one", () => {
    render(<HeroCarousel slides={SLIDES} />);

    expect(document.querySelectorAll("picture")).toHaveLength(2);

    act(() => jest.advanceTimersByTime(6_000));

    expect(document.querySelectorAll("picture")).toHaveLength(3);
  });

  it("opens links to other sites in a new tab", () => {
    render(<HeroCarousel slides={SLIDES} />);

    const outsideLink = screen.getByRole("link", { name: "Follow us", hidden: true });
    expect(outsideLink).toHaveAttribute("target", "_blank");
    expect(outsideLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("moves to the next slide by itself and starts over after the last", () => {
    render(<HeroCarousel slides={SLIDES} />);

    act(() => jest.advanceTimersByTime(6_000));
    expect(activeHeadline()).toBe("Second headline");
    act(() => jest.advanceTimersByTime(6_000));
    expect(activeHeadline()).toBe("Third headline");
    act(() => jest.advanceTimersByTime(6_000));
    expect(activeHeadline()).toBe("First headline");
  });

  it("lets the visitor choose a slide, go back and forward, and pause", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<HeroCarousel slides={SLIDES} />);

    await user.click(screen.getByRole("button", { name: /Show slide 3/ }));
    expect(activeHeadline()).toBe("Third headline");
    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(activeHeadline()).toBe("First headline");
    await user.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(activeHeadline()).toBe("Third headline");

    await user.click(screen.getByRole("button", { name: "Pause the slideshow" }));
    act(() => jest.advanceTimersByTime(30_000));
    expect(activeHeadline()).toBe("Third headline");
    await user.click(screen.getByRole("button", { name: "Play the slideshow" }));
    await user.unhover(screen.getByRole("region", { name: "Moments from Sidequest" }));
    act(() => jest.advanceTimersByTime(6_000));
    expect(activeHeadline()).toBe("First headline");
  });

  it("stands still while the visitor points at it or focuses inside it", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<HeroCarousel slides={SLIDES} />);
    const carousel = screen.getByRole("region", { name: "Moments from Sidequest" });

    await user.hover(carousel);
    act(() => jest.advanceTimersByTime(20_000));
    expect(activeHeadline()).toBe("First headline");
    await user.unhover(carousel);
    act(() => jest.advanceTimersByTime(6_000));
    expect(activeHeadline()).toBe("Second headline");

    await user.click(screen.getByRole("button", { name: "Next slide" }));
    act(() => jest.advanceTimersByTime(20_000));
    expect(activeHeadline()).toBe("Third headline");
    await user.tab();
    await user.click(document.body);
  });

  it("does not move and has no pause button when the visitor prefers less motion", () => {
    jest.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query.includes("prefers-reduced-motion"),
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    render(<HeroCarousel slides={SLIDES} />);

    act(() => jest.advanceTimersByTime(30_000));

    expect(activeHeadline()).toBe("First headline");
    expect(screen.queryByRole("button", { name: /slideshow/ })).not.toBeInTheDocument();
  });

  it("shows no controls for a single slide", () => {
    render(<HeroCarousel slides={[SLIDES[0]!]} />);

    expect(screen.queryByRole("button", { name: "Next slide" })).not.toBeInTheDocument();
    act(() => jest.advanceTimersByTime(30_000));
    expect(activeHeadline()).toBe("First headline");
  });
});
