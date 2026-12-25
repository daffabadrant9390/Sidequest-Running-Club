/** The path on this site that serves media files. The API builds its media addresses on it. */
export const MEDIA_PROXY_PATH = "/media";

function cleanMediaOrigin(mediaOriginUrl: string | undefined): string | null {
  const cleanedOrigin = mediaOriginUrl?.trim().replace(/\/+$/, "");
  return cleanedOrigin ? cleanedOrigin : null;
}

/**
 * Forwards /media/<file> on this site to the public media bucket. Some networks cannot reach the
 * r2.dev address of the bucket, so visitors load media from the same address as the website.
 * Returns nothing when no media address is set.
 */
export function buildMediaProxyRewrites(mediaOriginUrl: string | undefined) {
  const mediaOrigin = cleanMediaOrigin(mediaOriginUrl);
  if (!mediaOrigin) {
    return [];
  }
  return [{ source: `${MEDIA_PROXY_PATH}/:path*`, destination: `${mediaOrigin}/:path*` }];
}
