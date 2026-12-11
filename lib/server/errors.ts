import type { ErrorBody, ErrorCode } from "@/lib/types";

export interface ErrorSpec {
  status: number;
  retryable: boolean;
}

export const ERROR_TABLE = {
  BAD_REQUEST: { status: 400, retryable: false },
  FORBIDDEN_ORIGIN: { status: 403, retryable: false },
  CAPTURE_DISABLED: { status: 403, retryable: false },
  METHOD_NOT_ALLOWED: { status: 405, retryable: false },
  TOO_LARGE: { status: 413, retryable: false },
  IMAGE_TYPE: { status: 422, retryable: false },
  IMAGE_DIMENSIONS: { status: 422, retryable: false },
  NOT_A_REPORT: { status: 422, retryable: false },
  UNREADABLE: { status: 422, retryable: false },
  RATE_LIMITED: { status: 429, retryable: true },
  QUOTA_EXHAUSTED: { status: 429, retryable: true },
  UPSTREAM_ERROR: { status: 502, retryable: true },
  UPSTREAM_BAD_OUTPUT: { status: 502, retryable: true },
  DISABLED: { status: 503, retryable: true },
  UPSTREAM_TIMEOUT: { status: 504, retryable: true },
  INTERNAL: { status: 500, retryable: true },
} as const satisfies Record<ErrorCode, ErrorSpec>;

export function errorResponse(
  code: ErrorCode,
  retryAfterSeconds?: number,
): Response {
  const { status, retryable } = ERROR_TABLE[code];
  const body: ErrorBody = { error: { code, retryable } };
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (retryAfterSeconds !== undefined) {
    headers.set("Retry-After", String(retryAfterSeconds));
  }
  return Response.json(body, { status, headers });
}

function hasQuotaStatusOrCode(record: Record<string, unknown>): boolean {
  const status = record.status;
  const code = record.code;
  return (
    status === 429 ||
    code === 429 ||
    status === "RESOURCE_EXHAUSTED" ||
    code === "RESOURCE_EXHAUSTED"
  );
}

/** Map Google SDK/HTTP error to QUOTA_EXHAUSTED or UPSTREAM_ERROR without reading message. */
export function mapGoogleError(
  err: unknown,
): "QUOTA_EXHAUSTED" | "UPSTREAM_ERROR" {
  if (typeof err !== "object" || err === null) {
    return "UPSTREAM_ERROR";
  }
  const record = err as Record<string, unknown>;
  if (hasQuotaStatusOrCode(record)) {
    return "QUOTA_EXHAUSTED";
  }
  if (typeof record.error === "object" && record.error !== null) {
    if (hasQuotaStatusOrCode(record.error as Record<string, unknown>)) {
      return "QUOTA_EXHAUSTED";
    }
  }
  return "UPSTREAM_ERROR";
}
