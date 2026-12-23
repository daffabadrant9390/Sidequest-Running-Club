import type { NextConfig } from "next";

// Where the Express backend runs. In production this is the address of the backend Vercel project.
const BACKEND_URL = (process.env.BACKEND_URL?.trim() || "http://localhost:4000").replace(/\/$/, "");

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
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
