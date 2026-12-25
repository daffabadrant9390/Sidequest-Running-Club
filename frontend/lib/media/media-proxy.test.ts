import { buildMediaProxyRewrites, MEDIA_PROXY_PATH } from "./media-proxy";

describe("buildMediaProxyRewrites", () => {
  it("forwards the media path to the media bucket address", () => {
    expect(buildMediaProxyRewrites("https://pub-abc.r2.dev")).toEqual([
      { source: `${MEDIA_PROXY_PATH}/:path*`, destination: "https://pub-abc.r2.dev/:path*" },
    ]);
  });

  it("ignores spaces and a slash at the end of the address", () => {
    expect(buildMediaProxyRewrites("  https://pub-abc.r2.dev/  ")).toEqual([
      { source: "/media/:path*", destination: "https://pub-abc.r2.dev/:path*" },
    ]);
  });

  it.each([undefined, "", "   "])("returns nothing when the address is %p", (emptyAddress) => {
    expect(buildMediaProxyRewrites(emptyAddress)).toEqual([]);
  });
});
