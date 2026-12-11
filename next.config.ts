import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle (.next/standalone) for the Docker image. Vercel doesn't need it,
  // so it is only switched on by the Dockerfile (NEXT_OUTPUT=standalone).
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  poweredByHeader: false,
  // OG image routes read brand fonts from disk; make sure they ship with the serverless functions.
  outputFileTracingIncludes: {
    "/opengraph-image": ["./assets/fonts/**/*"],
    "/**/opengraph-image": ["./assets/fonts/**/*"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  /**
   * Custom-domain switch: once NEXT_PUBLIC_SITE_URL points at your own domain (e.g. https://srabaninahak.in),
   * visits to the old *.vercel.app address are permanently redirected there (same path).
   * Hosts to redirect come from REDIRECT_FROM_HOSTS (comma-separated), default srabaninahak.vercel.app.
   */
  async redirects() {
    const target = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
    if (!target || !/^https:\/\//.test(target)) return [];
    const targetHost = new URL(target).host;
    const from = (process.env.REDIRECT_FROM_HOSTS ?? "srabaninahak.vercel.app")
      .split(",")
      .map((h) => h.trim())
      .filter((h) => h && h !== targetHost);
    return from.map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: `${target}/:path*`,
      permanent: true,
    }));
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Nobody may frame the site (clickjacking); embedding others (Turnstile, PDFs) is unaffected.
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
