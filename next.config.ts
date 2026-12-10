import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole site is generated from a static OpenAPI catalogue, so every
  // route can be prerendered at build time.
  cacheComponents: false,
  // Hostinger's Node.js hosting expects a standalone server in .next.
  output: "standalone",
  // NEXT_DIST_DIR isolates a production build from the folder next dev is using.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  outputFileTracingIncludes: {
    "/api/auth/login": ["./prisma/mariadb/migrations/**/*.sql"],
  },
  experimental: {
    // Hostinger's build sandbox blocks the loopback TCP connection that
    // Turbopack's worker processes use to talk to the main process:
    //   "Node.js worker processes could not connect to Turbopack ...
    //    connect ECONNREFUSED 127.0.0.1:26749"
    // Worker threads avoid that socket entirely.
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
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
