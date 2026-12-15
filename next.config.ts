import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components / partial prefetching off: every page here is per-user (session cookie),
  // and the stricter prerender rules would only slow the team down.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
