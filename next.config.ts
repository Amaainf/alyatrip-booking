import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole site is generated from a static OpenAPI catalogue, so every
  // route can be prerendered at build time.
  cacheComponents: false,
  // Hostinger's Node.js hosting expects a standalone server in .next.
  output: "standalone",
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
