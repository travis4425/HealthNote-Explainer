import type { NextConfig } from "next";

export function buildCsp(isProduction = process.env.NODE_ENV === "production"): string {
  const scriptSrc = isProduction
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

export function getSecurityHeaders(isProduction = process.env.NODE_ENV === "production") {
  return [
    { key: "Content-Security-Policy", value: buildCsp(isProduction) },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  ];
}

export const securityHeaders = getSecurityHeaders();

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/v1/read": ["./fixtures/**"],
    "/accuracy": ["./eval/report/latest.json"],
    "/api/v1/explain": ["./data/sources.json", "./data/prewritten/*.json"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: getSecurityHeaders(),
      },
    ];
  },
};

export default nextConfig;
