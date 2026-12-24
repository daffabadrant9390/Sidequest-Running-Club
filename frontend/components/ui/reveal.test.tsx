import { act, render, screen } from "@testing-library/react";

import { Reveal } from "./reveal";

type ObserverCallback = (entries: { isIntersecting: boolean }[]) => void;

describe("Reveal", () => {
  const originalObserver = globalThis.IntersectionObserver;
  let callback: ObserverCallback = () => undefined;
  const disconnect = jest.fn();
  const observe = jest.fn();

  afterEach(() => {
    globalThis.IntersectionObserver = originalObserver;
    jest.clearAllMocks();
  });

  function installObserver() {
    globalThis.IntersectionObserver = jest.fn((observerCallback: ObserverCallback) => {
      callback = observerCallback;
      return { observe, disconnect, unobserve: jest.fn() };
    }) as unknown as typeof IntersectionObserver;
  }

  it("stays hidden until it scrolls into view, then shows once and stops watching", () => {
    installObserver();
    render(
      <Reveal variant="fade" delayMs={120}>
        <p>Hello</p>
      </Reveal>,
    );
    const wrapper = screen.getByText("Hello").parentElement;

    expect(wrapper).toHaveAttribute("data-revealed", "false");
    expect(wrapper).toHaveAttribute("data-reveal", "fade");
    expect(wrapper?.style.getPropertyValue("--reveal-delay")).toBe("120ms");
    expect(observe).toHaveBeenCalledWith(wrapper);

    act(() => callback([{ isIntersecting: false }]));
    expect(wrapper).toHaveAttribute("data-revealed", "false");

    act(() => callback([{ isIntersecting: true }]));
    expect(wrapper).toHaveAttribute("data-revealed", "true");
    expect(disconnect).toHaveBeenCalled();
  });

  it("shows the content right away when the browser cannot watch for scrolling", () => {
    // @ts-expect-error The test removes the browser feature.
    delete globalThis.IntersectionObserver;
    render(
      <Reveal className="extra">
        <p>Hello</p>
      </Reveal>,
    );

    expect(screen.getByText("Hello").parentElement).toHaveAttribute("data-revealed", "true");
    expect(screen.getByText("Hello").parentElement).toHaveClass("extra");
  });
});
