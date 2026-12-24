import { buildMapEmbedUrl, buildMapOpenUrl } from "./google-maps-links";

describe("buildMapEmbedUrl", () => {
  it("uses the coordinates of a link that has them", () => {
    for (const url of [
      "https://www.google.com/maps/place/Gudda/@-6.2146,106.8451,17z/data=x",
      "https://www.google.com/maps/place/Gudda/data=!3d-6.2146!4d106.8451",
      "https://www.google.com/maps?q=-6.2146,106.8451",
      "https://www.google.com/maps?ll=-6.2146%2C106.8451",
    ]) {
      expect(buildMapEmbedUrl({ name: "Gudda Coffee", url })).toBe(
        "https://www.google.com/maps?q=-6.2146%2C106.8451&z=16&output=embed",
      );
    }
  });

  it("uses the text of a link that searches for a place", () => {
    expect(
      buildMapEmbedUrl({
        name: "Gudda",
        url: "https://www.google.com/maps?q=Gudda+Coffee+Jakarta",
      }),
    ).toContain("q=Gudda%20Coffee%20Jakarta");
  });

  it("falls back to the name for a short link, a link that cannot be read or no link", () => {
    for (const url of ["https://maps.app.goo.gl/abc123", "not a link", null]) {
      expect(buildMapEmbedUrl({ name: "Gudda Coffee", url })).toBe(
        "https://www.google.com/maps?q=Gudda%20Coffee&z=16&output=embed",
      );
    }
  });
});

describe("buildMapOpenUrl", () => {
  it("opens the link of the admin, or searches for the name", () => {
    expect(buildMapOpenUrl({ name: "Gudda", url: "https://maps.app.goo.gl/abc" })).toBe(
      "https://maps.app.goo.gl/abc",
    );
    expect(buildMapOpenUrl({ name: "Gudda Coffee", url: null })).toBe(
      "https://www.google.com/maps/search/?api=1&query=Gudda%20Coffee",
    );
  });
});
