import { render, screen } from "@testing-library/react";

import {
  buildLegalPage,
  buildLegalSection,
} from "@/features/legal-pages/test-support/build-legal-page";

import { LegalPageMaintenance } from "./legal-page-maintenance";
import { LegalPageView } from "./legal-page-view";

describe("LegalPageView", () => {
  it("shows the title, description, last updated date, contents and numbered sections", () => {
    render(
      <LegalPageView
        legalPage={buildLegalPage({}, [
          buildLegalSection({
            id: "1",
            slug: "one",
            title: "One",
            bodyHtml: "<p>First <strong>bold</strong></p>",
          }),
          buildLegalSection({ id: "2", slug: "two", title: "Two" }),
        ])}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeInTheDocument();
    expect(screen.getByText("How we handle your data.")).toBeInTheDocument();
    expect(screen.getByText("Last updated: 20 December 2026")).toBeInTheDocument();
    const contents = screen.getByRole("navigation", { name: "Contents" });
    expect(contents.querySelectorAll("a")).toHaveLength(2);
    expect(contents.querySelector("a")).toHaveAttribute("href", "#one");
    expect(screen.getByRole("heading", { level: 2, name: "1. One" })).toBeInTheDocument();
    expect(screen.getByText("bold").tagName).toBe("STRONG");
  });

  it("removes scripts from the body", () => {
    const { container } = render(
      <LegalPageView
        legalPage={buildLegalPage({}, [
          buildLegalSection({
            bodyHtml: '<p>Hi</p><script>alert(1)</script><a href="javascript:x()">a</a>',
          }),
        ])}
      />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toContain("javascript:");
  });

  it("leaves out the description and the date when there are none", () => {
    render(<LegalPageView legalPage={buildLegalPage({ description: null, updatedAt: null })} />);
    expect(screen.queryByText(/Last updated/)).not.toBeInTheDocument();
    expect(screen.queryByText("How we handle your data.")).not.toBeInTheDocument();
  });
});

describe("LegalPageMaintenance", () => {
  it("tells visitors the content will be ready soon", () => {
    render(<LegalPageMaintenance title="Terms and Conditions" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Terms and Conditions" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Under maintenance")).toBeInTheDocument();
    expect(screen.getByText(/content will be ready soon/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });
});
