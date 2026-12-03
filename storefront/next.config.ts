import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  serverExternalPackages: ["better-sqlite3", "exceljs"],
  images: {
    // Product photography is served from /media (local uploads) or from the
    // original source host recorded at import time.
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
};

export default nextConfig;
