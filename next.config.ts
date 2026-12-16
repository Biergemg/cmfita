import createNextIntlPlugin from "next-intl/plugin";
import createBundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin();
const withBundleAnalyzer = createBundleAnalyzer({ enabled: process.env.ANALYZE === "true" });

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 96, 128, 256, 384],
  },
  // Solo en el host de Imperpre: el sitemap anterior anunciaba /privacy y /terms (páginas de FITA). Se redirigen a las
  // páginas legales propias de Imperpre. Las rutas de cmfita.com no cambian.
  async redirects() {
    const imperpreHost = [{ type: "host" as const, value: "imperpre\\..*" }];
    // Solo en cmfita.com: direcciones viejas que Search Console reporta como 404 (rutas sin idioma y slugs en español
    // bajo /en). Se mandan a la página vigente con redirección permanente.
    const legacyCorporate = [
      { source: "/blog", destination: "/es/blog" },
      { source: "/blog/:slug", destination: "/es/blog/:slug" },
      { source: "/services", destination: "/es/services" },
      { source: "/services/:slug", destination: "/es/services/:slug" },
      { source: "/team", destination: "/es/team" },
      { source: "/privacy", destination: "/es/privacy" },
      { source: "/terms", destination: "/es/terms" },
      { source: "/cookies", destination: "/es/cookies" },
      { source: "/en/services/mantenimiento-refuerzo", destination: "/en/services/maintenance-reinforcement" },
      { source: "/en/services/fabricacion-estructural", destination: "/en/services/structural-fabrication" },
      { source: "/en/services/instalacion-estructural", destination: "/en/services/structural-installation" },
      { source: "/en/blog/licitaciones-industriales-proveedor", destination: "/es/blog/licitaciones-industriales-proveedor" },
      { source: "/en/blog/infraestructura-industrial-mantenimiento", destination: "/es/blog/infraestructura-industrial-mantenimiento" },
    ].map((rule) => ({ ...rule, missing: imperpreHost, permanent: true }));
    return [
      { source: "/:locale(es|en)/privacy", has: imperpreHost, destination: "/es/privacidad", permanent: true },
      { source: "/:locale(es|en)/terms", has: imperpreHost, destination: "/es/terminos", permanent: true },
      ...legacyCorporate,
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "Content-Security-Policy", value: "default-src 'self'; img-src 'self' data: https:; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://api.resend.com; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self' mailto:;" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }
        ],
      },
    ];
  },
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
