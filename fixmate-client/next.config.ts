import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // NEXT_API_URL is not prefixed with NEXT_PUBLIC_, so Next.js would normally
  // keep it server-only. Listing it here inlines the value into the browser
  // bundle, where the shared Axios client needs it.
  env: {
    NEXT_API_URL: process.env.NEXT_API_URL ?? "",
  },
  /* config options here */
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
};

export default nextConfig;
