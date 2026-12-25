import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(self), microphone=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingIncludes: { "/**": ["./data/**/*"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/data/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
  // Keep links from the previous static site working.
  async redirects() {
    return [
      { source: "/index.html", has: [{ type: "query", key: "oobCode" }], destination: "/reset-password", permanent: false },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/privacy.html", destination: "/privacy", permanent: true },
      { source: "/terms.html", destination: "/terms", permanent: true },
      { source: "/account-deletion.html", destination: "/account-deletion", permanent: true },
      { source: "/admin.html", destination: "/admin", permanent: true },
    ];
  },
};

export default config;
