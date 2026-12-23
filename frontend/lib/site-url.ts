const LOCAL_SITE_URL = "http://localhost:3000";

/**
 * The address the website is served from, used for canonical links, the sitemap and share previews.
 * Set NEXT_PUBLIC_SITE_URL once the site has its own address. Until then the free Vercel address
 * of the project (a system variable that Vercel fills in) is used.
 */
export function getSiteUrl(): URL {
  const configuredAddress = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredAddress) {
    return new URL(configuredAddress);
  }
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelHost) {
    return new URL(`https://${vercelHost}`);
  }
  return new URL(LOCAL_SITE_URL);
}

/** A full address for a path of this site, such as "/gallery". */
export function buildAbsoluteUrl(path: string): string {
  return new URL(path, getSiteUrl()).toString();
}
