import { describe, expect, it } from "vitest";
import { ERROR_TABLE, errorResponse, mapGoogleError } from "@/lib/server/errors";
import { ErrorBodySchema, type ErrorCode } from "@/lib/types";

const EXPECTED_ERROR_ROWS: Array<[ErrorCode, number, boolean]> = [
  ["BAD_REQUEST", 400, false],
  ["FORBIDDEN_ORIGIN", 403, false],
  ["CAPTURE_DISABLED", 403, false],
  ["METHOD_NOT_ALLOWED", 405, false],
  ["TOO_LARGE", 413, false],
  ["IMAGE_TYPE", 422, false],
  ["IMAGE_DIMENSIONS", 422, false],
  ["NOT_A_REPORT", 422, false],
  ["UNREADABLE", 422, false],
  ["RATE_LIMITED", 429, true],
  ["QUOTA_EXHAUSTED", 429, true],
  ["UPSTREAM_ERROR", 502, true],
  ["UPSTREAM_BAD_OUTPUT", 502, true],
  ["DISABLED", 503, true],
  ["UPSTREAM_TIMEOUT", 504, true],
  ["INTERNAL", 500, true],
];

describe("ERROR_TABLE and errorResponse", () => {
  it("covers every row of the error table", () => {
    expect(Object.keys(ERROR_TABLE)).toHaveLength(EXPECTED_ERROR_ROWS.length);
  });

  it.each(EXPECTED_ERROR_ROWS)(
    "returns status %i and retryable %s for %s with security headers",
    async (code, expectedStatus, expectedRetryable) => {
      const res = errorResponse(code);
      expect(res.status).toBe(expectedStatus);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(res.headers.get("Content-Type")).toContain("application/json");

      const json = await res.json();
      const parsed = ErrorBodySchema.parse(json);
      expect(parsed.error.code).toBe(code);
      expect(parsed.error.retryable).toBe(expectedRetryable);
    },
  );

  it("sets Retry-After header when provided", () => {
    const res = errorResponse("RATE_LIMITED", 60);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
  });
});

describe("mapGoogleError", () => {
  it("maps HTTP 429 status or code to QUOTA_EXHAUSTED", () => {
    expect(mapGoogleError({ status: 429 })).toBe("QUOTA_EXHAUSTED");
    expect(mapGoogleError({ code: 429 })).toBe("QUOTA_EXHAUSTED");
    expect(mapGoogleError({ error: { code: 429 } })).toBe("QUOTA_EXHAUSTED");
  });

  it("maps RESOURCE_EXHAUSTED status or code to QUOTA_EXHAUSTED", () => {
    expect(mapGoogleError({ status: "RESOURCE_EXHAUSTED" })).toBe(
      "QUOTA_EXHAUSTED",
    );
    expect(mapGoogleError({ code: "RESOURCE_EXHAUSTED" })).toBe(
      "QUOTA_EXHAUSTED",
    );
    expect(
      mapGoogleError({ error: { status: "RESOURCE_EXHAUSTED" } }),
    ).toBe("QUOTA_EXHAUSTED");
  });

  it("ignores message even if it contains RESOURCE_EXHAUSTED or 429", () => {
    const err = {
      status: 500,
      message: "FAKE_PROMPT RESOURCE_EXHAUSTED 429",
    };
    expect(mapGoogleError(err)).toBe("UPSTREAM_ERROR");
  });

  it("maps non-quota and non-object errors to UPSTREAM_ERROR", () => {
    expect(mapGoogleError({ status: 503 })).toBe("UPSTREAM_ERROR");
    expect(mapGoogleError(null)).toBe("UPSTREAM_ERROR");
    expect(mapGoogleError("FAKE_ERROR_TEXT")).toBe("UPSTREAM_ERROR");
  });
});
