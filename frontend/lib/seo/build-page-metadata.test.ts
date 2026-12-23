import { buildPageMetadata } from "./build-page-metadata";

describe("buildPageMetadata", () => {
  it("gives a page its canonical address, share cards and permission to be indexed", () => {
    const metadata = buildPageMetadata({
      title: "Gallery",
      description: "Photos from our runs.",
      path: "/gallery",
    });

    expect(metadata.title).toBe("Gallery");
    expect(metadata.alternates?.canonical).toBe("/gallery");
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.openGraph).toMatchObject({
      title: "Gallery | Sidequest Running Club",
      url: "/gallery",
    });
    expect(metadata.openGraph).toMatchObject({ images: [{ url: "/og-image.png" }] });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      images: ["/og-image.png"],
    });
  });

  it("uses a given picture, with its description, for share previews", () => {
    const metadata = buildPageMetadata({
      title: "Weekly run",
      description: "Join us.",
      path: "/weekly-run",
      imageUrl: "https://media.test/banner.webp",
      imageAlt: "Runners at the start",
    });

    expect(metadata.openGraph).toMatchObject({
      images: [{ url: "https://media.test/banner.webp", alt: "Runners at the start" }],
    });
    expect(metadata.twitter).toMatchObject({ images: ["https://media.test/banner.webp"] });
  });

  it("can keep a page that is not ready out of search results", () => {
    const metadata = buildPageMetadata({
      title: "Membership",
      description: "Soon.",
      path: "/membership",
      imageUrl: "https://media.test/a.webp",
      isHiddenFromSearch: true,
    });

    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.openGraph).toMatchObject({ images: [{ alt: "Membership" }] });
  });
});
