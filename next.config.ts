import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El CSV se lee con fs en runtime; hay que declararlo para que Vercel lo incluya en la función.
  outputFileTracingIncludes: {
    "/api/**": ["./data/**"],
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
};

export default nextConfig;
