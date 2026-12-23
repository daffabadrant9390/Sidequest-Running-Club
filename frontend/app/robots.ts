import type { MetadataRoute } from "next";

import { buildAbsoluteUrl } from "@/lib/site-url";

/** Search engines may read the public pages. The dashboard and the API are not for them. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: buildAbsoluteUrl("/sitemap.xml"),
  };
}
