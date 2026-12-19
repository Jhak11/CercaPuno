import type { NextConfig } from "next";

// Fotos subidas a Supabase Storage (producción)
const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: {
    remotePatterns: supabase ? [{ protocol: "https", hostname: supabase.hostname, pathname: "/storage/v1/object/public/**" }] : [],
  },
  partialPrefetching: true,
  // "Tiendas" ahora se llaman "Comercios": los enlaces antiguos siguen funcionando
  async redirects() {
    return [
      { source: "/tiendas", destination: "/comercios", permanent: true },
      { source: "/tiendas/:slug", destination: "/comercios/:slug", permanent: true },
      { source: "/cuenta/tiendas", destination: "/cuenta/comercios", permanent: true },
      // "Solicitudes" ahora se llaman "Pedidos"
      { source: "/solicitudes", destination: "/pedidos", permanent: true },
      { source: "/solicitudes/nueva", destination: "/pedidos/nuevo", permanent: true },
      { source: "/solicitudes/:id", destination: "/pedidos/:id", permanent: true },
      { source: "/solicitudes/:id/editar", destination: "/pedidos/:id/editar", permanent: true },
      { source: "/cuenta/solicitudes", destination: "/cuenta/pedidos", permanent: true },
      { source: "/negocios/solicitudes", destination: "/negocios/pedidos", permanent: true },
    ];
  },
  experimental: {
    // Fotos de productos y solicitudes (se comprimen en el navegador antes de enviar)
    serverActions: { bodySizeLimit: "9mb" },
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
