import { render, screen } from "@testing-library/react";

import { buildSiteLinks } from "@/lib/site-links";

import { SiteFooter } from "./site-footer";

const EVERYTHING_SET = buildSiteLinks({
  contactEmail: "hello@sidequest.test",
  whatsappNumber: null,
  whatsappChannelUrl: "https://whatsapp.example.test/channel",
  instagramHandle: "sidequestrunners",
  threadsHandle: "sidequestrunners",
  stravaClubUrl: "https://www.strava.com/clubs/sidequest",
  footerLine: "Run free with us.",
});

describe("SiteFooter", () => {
  it("links to every page, Instagram and the admin sign-in", () => {
    render(<SiteFooter links={buildSiteLinks(null)} />);

    for (const [name, href] of [
      ["Weekly Run", "/weekly-run"],
      ["Gallery", "/gallery"],
      ["Contact", "/contact"],
      ["Membership", "/membership"],
      ["Partners", "/partners"],
      ["Admin login", "/admin/log-in"],
    ]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    }
    expect(screen.getByRole("link", { name: /Instagram/ })).toHaveAttribute(
      "href",
      "https://www.instagram.com/sidequestrunners",
    );
    expect(screen.queryByRole("link", { name: "WhatsApp channel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Threads" })).not.toBeInTheDocument();
  });

  it("adds the links and the line that the settings have", () => {
    render(<SiteFooter links={EVERYTHING_SET} />);

    expect(screen.getByRole("link", { name: "WhatsApp channel" })).toHaveAttribute(
      "href",
      "https://whatsapp.example.test/channel",
    );
    expect(screen.getByRole("link", { name: "Threads" })).toHaveAttribute(
      "href",
      "https://www.threads.net/@sidequestrunners",
    );
    expect(screen.getByRole("link", { name: "Strava club" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "hello@sidequest.test" })).toHaveAttribute(
      "href",
      "mailto:hello@sidequest.test",
    );
    expect(screen.getByText("Run free with us.")).toBeInTheDocument();
  });
});
