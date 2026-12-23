import {
  buildResponsiveImageSource,
  createResponsiveImageLoader,
  type ResponsiveImageSource,
} from "./responsive-image";

const SOURCE: ResponsiveImageSource = {
  fullUrl: "https://m.test/a.webp",
  fullWidthInPixels: 2400,
  smallerVersions: [
    { widthInPixels: 960, url: "https://m.test/a-960w.webp" },
    { widthInPixels: 480, url: "https://m.test/a-480w.webp" },
  ],
};

describe("createResponsiveImageLoader", () => {
  const loader = createResponsiveImageLoader(SOURCE);

  it("picks the smallest copy that is wide enough", () => {
    expect(loader({ src: "x", width: 300 })).toBe("https://m.test/a-480w.webp");
    expect(loader({ src: "x", width: 480 })).toBe("https://m.test/a-480w.webp");
    expect(loader({ src: "x", width: 700 })).toBe("https://m.test/a-960w.webp");
  });

  it("falls back to the full size file when no copy is wide enough", () => {
    expect(loader({ src: "x", width: 1920 })).toBe("https://m.test/a.webp");
  });
});

describe("buildResponsiveImageSource", () => {
  it("has no source without an address", () => {
    expect(buildResponsiveImageSource({ publicUrl: null })).toBeNull();
  });

  it("uses empty defaults for media from an older backend", () => {
    expect(buildResponsiveImageSource({ publicUrl: "https://m.test/a.webp" })).toEqual({
      fullUrl: "https://m.test/a.webp",
      fullWidthInPixels: null,
      smallerVersions: [],
    });
  });

  it("keeps the width and the smaller copies", () => {
    expect(
      buildResponsiveImageSource({
        publicUrl: "https://m.test/a.webp",
        widthInPixels: 2400,
        smallerVersions: SOURCE.smallerVersions,
      }),
    ).toEqual(SOURCE);
  });
});
