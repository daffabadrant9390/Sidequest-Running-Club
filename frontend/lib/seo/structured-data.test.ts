import { buildGalleryItem } from "@/features/gallery/test-support/build-gallery-item";
import { buildRun } from "@/features/weekly-runs/test-support/build-run";
import { buildSiteLinks } from "@/lib/site-links";

import {
  buildBreadcrumbStructuredData,
  buildImageGalleryStructuredData,
  buildOrganizationStructuredData,
  buildRunEventStructuredData,
  buildWebSiteStructuredData,
  describeGalleryItem,
} from "./structured-data";

describe("structured data", () => {
  it("describes the club with the profiles it has", () => {
    const links = buildSiteLinks({
      contactEmail: "hello@sidequest.test",
      whatsappNumber: null,
      whatsappChannelUrl: null,
      instagramHandle: "sidequestrunners",
      threadsHandle: null,
      stravaClubUrl: "https://www.strava.com/clubs/sidequest",
      footerLine: null,
    });

    expect(buildOrganizationStructuredData(links)).toMatchObject({
      "@type": "SportsClub",
      email: "hello@sidequest.test",
      sameAs: [
        "https://www.instagram.com/sidequestrunners",
        "https://www.strava.com/clubs/sidequest",
      ],
    });
    expect(buildOrganizationStructuredData(buildSiteLinks(null))).not.toHaveProperty("email");
    expect(buildWebSiteStructuredData()).toMatchObject({ "@type": "WebSite", inLanguage: "en" });
  });

  it("describes the next run as an event with its place, banner and capacity", () => {
    const event = buildRunEventStructuredData(
      buildRun({
        title: "Sunday Long Run",
        capacity: 40,
        description: "Easy pace.",
        banner: {
          mediaAssetId: "m",
          publicUrl: "https://media.test/b.webp",
          widthInPixels: 1600,
          heightInPixels: 900,
        },
      }),
    );

    expect(event).toMatchObject({
      "@type": "SportsEvent",
      name: "Sunday Long Run",
      description: "Easy pace.",
      image: ["https://media.test/b.webp"],
      maximumAttendeeCapacity: 40,
    });
  });

  it("leaves out what a run does not have", () => {
    const event = buildRunEventStructuredData(
      buildRun({ capacity: null, description: null, banner: null }),
    );

    expect(event).not.toHaveProperty("description");
    expect(event).not.toHaveProperty("image");
    expect(event).not.toHaveProperty("maximumAttendeeCapacity");
  });

  it("lists only photos in the gallery data, each with a description", () => {
    const photo = buildGalleryItem({
      id: "5b0d1b84-3d0a-4a58-8d37-2a3c2a8c6a11",
      altText: "Runners at GBK",
    });
    const video = buildGalleryItem({
      id: "6b0d1b84-3d0a-4a58-8d37-2a3c2a8c6a12",
      media: {
        id: "6b0d1b84-3d0a-4a58-8d37-2a3c2a8c6a13",
        mediaKind: "video",
        publicUrl: "https://m.test/v.mp4",
      },
    });

    const gallery = buildImageGalleryStructuredData([photo, video], "/gallery");

    expect(gallery.image).toHaveLength(1);
    expect(gallery.image[0]).toMatchObject({ description: "Runners at GBK" });
  });

  it("falls back from alt text to caption to the tag", () => {
    expect(
      describeGalleryItem(
        buildGalleryItem({ altText: null, caption: "Finish line", tag: "Event" }),
      ),
    ).toBe("Finish line");
    expect(
      describeGalleryItem(buildGalleryItem({ altText: null, caption: null, tag: "Event" })),
    ).toBe("Event photo from a Sidequest run in Jakarta");
  });

  it("numbers the steps of a breadcrumb", () => {
    expect(
      buildBreadcrumbStructuredData([
        { name: "Home", path: "/" },
        { name: "Gallery", path: "/gallery" },
      ]).itemListElement[1],
    ).toMatchObject({ position: 2, name: "Gallery" });
  });
});
