import type { NextConfig } from "next";

const onVercel = Boolean(process.env.VERCEL);
/** Set by Vercel once a Blob store is connected to the project. */
const hasStorage = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;

const nextConfig: NextConfig = {
  env: {
    // Vercel refuses request bodies above 4.5 MB, so larger files need the Blob store.
    NEXT_PUBLIC_STORAGE_ABOVE_MB: hasStorage ? "4" : "",
    NEXT_PUBLIC_MAX_FILE_MB: process.env.NEXT_PUBLIC_MAX_FILE_MB || (onVercel && !hasStorage ? "4" : "20"),
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || (vercelUrl ? `https://${vercelUrl}` : ""),
  },
  output: onVercel ? undefined : "standalone",
  poweredByHeader: false,
  // Each language has its own root layout, so the 404 page needs one of its own.
  experimental: { globalNotFound: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
