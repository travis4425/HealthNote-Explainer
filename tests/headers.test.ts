import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig, { getSecurityHeaders, securityHeaders } from "@/next.config";

function toHeaderMap(headers: { key: string; value: string }[]) {
  return new Map(headers.map((h) => [h.key, h.value]));
}

function parseCsp(csp: string) {
  return new Map(
    csp
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((directive) => {
        const [name, ...values] = directive.split(/\s+/);
        return [name, values] as const;
      }),
  );
}

describe("Security headers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("applies security headers to all routes in nextConfig.headers()", async () => {
    const rules = await nextConfig.headers?.();
    expect(rules).toBeDefined();
    expect(rules).toHaveLength(1);
    expect(rules?.[0].source).toBe("/:path*");
    expect(rules?.[0].headers).toEqual(securityHeaders);
  });

  it("includes all required security headers with expected values", () => {
    const map = toHeaderMap(securityHeaders);

    expect(map.get("Referrer-Policy")).toBe("no-referrer");
    expect(map.get("Permissions-Policy")).toBe(
      "camera=(self), microphone=(), geolocation=()",
    );
    expect(map.get("X-Content-Type-Options")).toBe("nosniff");
    expect(map.get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains",
    );
    expect(map.get("Content-Security-Policy")).toBeTruthy();
  });

  it("enforces strict CSP directives without external origins", () => {
    const csp = toHeaderMap(getSecurityHeaders(true)).get("Content-Security-Policy")!;
    const directives = parseCsp(csp);

    expect(directives.get("default-src")).toEqual(["'self'"]);
    expect(directives.get("script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(directives.get("style-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(directives.get("img-src")).toEqual(["'self'", "blob:", "data:"]);
    expect(directives.get("media-src")).toEqual(["'self'", "blob:"]);
    expect(directives.get("font-src")).toEqual(["'self'"]);
    expect(directives.get("connect-src")).toEqual(["'self'"]);
    expect(directives.get("frame-ancestors")).toEqual(["'none'"]);
    expect(directives.get("base-uri")).toEqual(["'self'"]);
    expect(directives.get("form-action")).toEqual(["'self'"]);
    expect(directives.get("object-src")).toEqual(["'none'"]);

    expect(csp).not.toContain("https:");
    expect(csp).not.toContain("http:");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it("omits 'unsafe-eval' in production and allows it only outside production", async () => {
    const devCsp = toHeaderMap(getSecurityHeaders(false)).get("Content-Security-Policy")!;
    expect(parseCsp(devCsp).get("script-src")).toEqual([
      "'self'",
      "'unsafe-inline'",
      "'unsafe-eval'",
    ]);

    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const prodModule = await import("@/next.config");
    const prodCsp = toHeaderMap(prodModule.securityHeaders).get(
      "Content-Security-Policy",
    )!;
    expect(prodCsp).not.toContain("'unsafe-eval'");
    expect(parseCsp(prodCsp).get("script-src")).toEqual(["'self'", "'unsafe-inline'"]);
  });
});
