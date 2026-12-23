import { buildAbsoluteUrl, getSiteUrl } from "./site-url";

describe("site address", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  });

  it("falls back to the local address in development", () => {
    expect(getSiteUrl().origin).toBe("http://localhost:3000");
  });

  it("uses the Vercel address of the project when there is no own address", () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "sidequest.vercel.app";

    expect(getSiteUrl().origin).toBe("https://sidequest.vercel.app");
  });

  it("prefers the address set for the site", () => {
    process.env.NEXT_PUBLIC_SITE_URL = " https://sidequest.run ";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "sidequest.vercel.app";

    expect(getSiteUrl().origin).toBe("https://sidequest.run");
    expect(buildAbsoluteUrl("/gallery")).toBe("https://sidequest.run/gallery");
  });
});
