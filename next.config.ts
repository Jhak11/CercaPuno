import type { NextConfig } from "next";

// Fotos subidas a Supabase Storage (producción)
const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: {
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase.hostname, pathname: "/storage/v1/object/public/**" }] : [],
  },
  partialPrefetching: true,
  experimental: {
    // Fotos de productos y solicitudes (se comprimen en el navegador antes de enviar)
    serverActions: { bodySizeLimit: "5mb" },
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
