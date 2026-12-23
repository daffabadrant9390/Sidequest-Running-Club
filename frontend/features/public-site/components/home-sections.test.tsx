import { render, screen } from "@testing-library/react";

import { buildGalleryItem } from "@/features/gallery/test-support/build-gallery-item";
import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { buildSiteLinks } from "@/lib/site-links";

import { HomeFallbackHero } from "./home-fallback-hero";
import { HomeGalleryPreview } from "./home-gallery-preview";
import { HomeIntro } from "./home-intro";
import { HomeJoinSection } from "./home-join-section";
import { HomeNextRun } from "./home-next-run";
import { PageHeading } from "./page-heading";
import { UpcomingSoonPage } from "./upcoming-soon-page";

describe("home page sections", () => {
  it("introduces the club", () => {
    render(<HomeIntro />);

    expect(screen.getByRole("heading", { name: /A running club in Jakarta/ })).toBeInTheDocument();
  });

  it("shows the next run and the way to join it", () => {
    render(<HomeNextRun run={buildRun({ title: "Sunday Long Run" })} />);

    expect(screen.getByRole("heading", { name: "Sunday Long Run" })).toBeInTheDocument();
    expect(screen.getByText("Sun, 27 Dec 2026")).toBeInTheDocument();
    expect(screen.getByText("Gelora Bung Karno, Gate 5")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join this run" })).toHaveAttribute(
      "href",
      "/weekly-run#join",
    );
  });

  it("says the next run is being planned when there is none", () => {
    render(<HomeNextRun run={null} />);

    expect(screen.getByRole("heading", { name: "Next run is being planned" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See the Weekly Run page" })).toHaveAttribute(
      "href",
      "/weekly-run",
    );
  });

  it("previews up to six photos and links to the gallery", () => {
    const items = Array.from({ length: 8 }, (_, index) =>
      buildGalleryItem({
        id: `4d3c2b1a-0f9e-4d8c-8b7a-6f5e4d3c2b0${index}`,
        altText: `Photo ${index}`,
      }),
    );
    render(<HomeGalleryPreview items={items} />);

    expect(screen.getAllByRole("img")).toHaveLength(6);
    expect(screen.getByRole("link", { name: "See the full gallery" })).toHaveAttribute(
      "href",
      "/gallery",
    );
  });

  it("leaves the preview out when there are no photos", () => {
    const { container } = render(
      <HomeGalleryPreview
        items={[
          buildGalleryItem({
            media: {
              id: "5e4d3c2b-1a0f-4e9d-8c8b-7a6f5e4d3c2b",
              mediaKind: "video",
              publicUrl: "https://m.test/v.mp4",
            },
          }),
        ]}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("offers the WhatsApp channel first when it is set", () => {
    render(
      <HomeJoinSection
        links={buildSiteLinks({
          contactEmail: null,
          whatsappNumber: null,
          whatsappChannelUrl: "https://whatsapp.example.test/channel",
          instagramHandle: "sidequestrunners",
          threadsHandle: null,
          stravaClubUrl: null,
          footerLine: null,
        })}
      />,
    );

    expect(screen.getByRole("link", { name: "Join the WhatsApp channel" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Follow @sidequestrunners" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });

  it("offers Instagram and contact without a WhatsApp channel", () => {
    render(<HomeJoinSection links={buildSiteLinks(null)} />);

    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Follow @/ })).toBeInTheDocument();
  });

  it("has a plain hero when there are no slides", () => {
    render(<HomeFallbackHero />);

    expect(screen.getByRole("link", { name: "See this week's run" })).toHaveAttribute(
      "href",
      "/weekly-run",
    );
  });
});

describe("inner page pieces", () => {
  it("headline with a summary, or without", () => {
    const { rerender } = render(<PageHeading label="Gallery" title="Gallery" summary="Moments." />);
    expect(screen.getByRole("heading", { level: 1, name: "Gallery" })).toBeInTheDocument();
    expect(screen.getByText("Moments.")).toBeInTheDocument();

    rerender(<PageHeading label="Gallery" title="Gallery" />);
    expect(screen.queryByText("Moments.")).not.toBeInTheDocument();
  });

  it("an upcoming soon page explains and leads home", () => {
    render(<UpcomingSoonPage label="Membership" title="Membership" description="Planned." />);

    expect(screen.getByRole("heading", { level: 1, name: "Membership" })).toBeInTheDocument();
    expect(screen.getByText("Upcoming soon")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });
});
