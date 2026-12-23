import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

  it("has a button to switch the theme", () => {
    usePathnameMock.mockReturnValue("/");
    render(<SiteHeader />);

    expect(screen.getByRole("button", { name: /^Theme:/ })).toBeInTheDocument();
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

  describe("phone menu", () => {
    it("opens a drawer with the pages and the join button, and closes it again", async () => {
      const user = userEvent.setup();
      usePathnameMock.mockReturnValue("/gallery");
      render(<SiteHeader />);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Open menu" }));
      const drawer = screen.getByRole("dialog", { name: "Menu" });
      expect(within(drawer).getByRole("link", { name: "Gallery" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(within(drawer).getByRole("link", { name: "Home" })).not.toHaveAttribute(
        "aria-current",
      );
      expect(within(drawer).getByRole("link", { name: "Join this Sunday" })).toHaveAttribute(
        "href",
        "/weekly-run#join",
      );

      await user.click(within(drawer).getByRole("button", { name: "Close menu" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("closes when a page is chosen or Escape is pressed", async () => {
      const user = userEvent.setup();
      usePathnameMock.mockReturnValue("/");
      render(<SiteHeader />);

      await user.click(screen.getByRole("button", { name: "Open menu" }));
      await user.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Contact" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Open menu" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("link", { name: "Join this Sunday" }),
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Open menu" }));
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
