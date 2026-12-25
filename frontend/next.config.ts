import type { NextConfig } from "next";

import { buildMediaProxyRewrites } from "./lib/media/media-proxy";

// Where the Express backend runs. In production this is the address of the backend Vercel project.
const BACKEND_URL = (process.env.BACKEND_URL?.trim() || "http://localhost:4000").replace(/\/$/, "");

// Where the public media bucket lives (its r2.dev address for now, a custom domain later). Media is
// served from /media on this site, because some networks cannot reach the r2.dev address.
const MEDIA_ORIGIN_URL = process.env.MEDIA_ORIGIN_URL;

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The browser only talks to this site. Requests to /api go to the backend, so the sign-in cookie
  // belongs to one address and works on a free vercel.app domain too.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` },
      ...buildMediaProxyRewrites(MEDIA_ORIGIN_URL),
    ];
  },
};

export default nextConfig;
