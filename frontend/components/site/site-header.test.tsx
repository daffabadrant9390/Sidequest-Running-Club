import { render, screen } from "@testing-library/react";

import { SiteHeader } from "./site-header";

const usePathnameMock = jest.fn();
jest.mock("next/navigation", () => ({ usePathname: () => usePathnameMock() }));

describe("SiteHeader", () => {
  it("links to the pages and to the registration form", () => {
    usePathnameMock.mockReturnValue("/");
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Weekly Run" })).toHaveAttribute("href", "/weekly-run");
    expect(screen.getByRole("link", { name: "Join this Sunday" })).toHaveAttribute(
      "href",
      "/weekly-run#join",
    );
  });

  it("marks the page that is open", () => {
    usePathnameMock.mockReturnValue("/weekly-run");
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Weekly Run" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("marks the home page only on its own address", () => {
    usePathnameMock.mockReturnValue("/");
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  });
});
