import { render, screen } from "@testing-library/react";

import { buildSiteLinks } from "@/lib/site-links";

import { ContactDetails } from "./contact-details";

describe("ContactDetails", () => {
  it("lists every way to reach the club that the settings have", () => {
    render(
      <ContactDetails
        links={buildSiteLinks({
          contactEmail: "hello@sidequest.test",
          whatsappNumber: "+6281234567890",
          whatsappChannelUrl: null,
          instagramHandle: "sidequestrunners",
          threadsHandle: "sidequestrunners",
          stravaClubUrl: "https://www.strava.com/clubs/sidequest",
          footerLine: null,
        })}
      />,
    );

    expect(screen.getByRole("link", { name: "Chat with us" })).toHaveAttribute(
      "href",
      "https://wa.me/6281234567890",
    );
    expect(screen.getByRole("link", { name: "hello@sidequest.test" })).toHaveAttribute(
      "href",
      "mailto:hello@sidequest.test",
    );
    expect(screen.getByRole("link", { name: "@sidequestrunners" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Threads" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Our Strava club" })).toBeInTheDocument();
  });

  it("shows only Instagram when nothing else is set", () => {
    render(<ContactDetails links={buildSiteLinks(null)} />);

    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
