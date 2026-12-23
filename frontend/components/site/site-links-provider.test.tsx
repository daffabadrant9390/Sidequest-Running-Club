import { render, screen } from "@testing-library/react";

import { buildSiteLinks } from "@/lib/site-links";

import { SiteLinksProvider, useSiteLinks } from "./site-links-provider";

function ShowInstagram() {
  return <p>{useSiteLinks().instagramHandle}</p>;
}

describe("SiteLinksProvider", () => {
  it("falls back to the club account outside a provider", () => {
    render(<ShowInstagram />);

    expect(screen.getByText("sidequestrunners")).toBeInTheDocument();
  });

  it("hands over the links from the settings", () => {
    const links = buildSiteLinks({
      contactEmail: null,
      whatsappNumber: null,
      whatsappChannelUrl: null,
      instagramHandle: "other_account",
      threadsHandle: null,
      stravaClubUrl: null,
      footerLine: null,
    });
    render(
      <SiteLinksProvider links={links}>
        <ShowInstagram />
      </SiteLinksProvider>,
    );

    expect(screen.getByText("other_account")).toBeInTheDocument();
  });
});
