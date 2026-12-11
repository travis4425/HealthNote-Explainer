import type { z } from "zod";
import { getEnv, type ServerEnv } from "@/lib/server/env";
import { errorResponse } from "@/lib/server/errors";
import { log } from "@/lib/server/log";
import { checkRateLimit, type RateLimitRoute } from "@/lib/server/rate-limit";

export const MAX_BODY_BYTES = 4 * 1024 * 1024;

const PROD_ORIGIN = "https://healthnote-explainer.vercel.app";
const DEV_ORIGIN = "http://localhost:3000";

export interface GuardOptions<T> {
  route: RateLimitRoute;
  schema: z.ZodType<T>;
  usesExternal: boolean;
}

export type GuardHandler<T> = (ctx: {
  data: T;
  req: Request;
}) => Promise<Response> | Response;

function buildAllowedOrigins(env: ServerEnv): Set<string> {
  const origins = new Set<string>([PROD_ORIGIN, DEV_ORIGIN]);
  if (env.VERCEL_URL) {
    origins.add(`https://${env.VERCEL_URL}`);
  }
  if (env.VERCEL_BRANCH_URL) {
    origins.add(`https://${env.VERCEL_BRANCH_URL}`);
  }
  return origins;
}

function isJsonContentType(req: Request): boolean {
  const raw = req.headers.get("content-type");
  if (!raw) {
    return false;
  }
  const mediaType = raw.split(";")[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

function extractClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (!forwarded) {
    return "unknown";
  }
  const first = forwarded.split(",")[0]?.trim();
  return first || "unknown";
}

async function readBodyWithLimit(
  req: Request,
  maxBytes: number,
): Promise<string | null> {
  if (!req.body) {
    return "";
  }
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(combined);
}

function withSecurityHeaders(res: Response): Response {
  const hasCacheControl = res.headers.has("Cache-Control");
  const hasContentTypeOptions = res.headers.has("X-Content-Type-Options");
  if (hasCacheControl && hasContentTypeOptions) {
    return res;
  }
  const headers = new Headers(res.headers);
  if (!hasCacheControl) {
    headers.set("Cache-Control", "no-store");
  }
  if (!hasContentTypeOptions) {
    headers.set("X-Content-Type-Options", "nosniff");
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

/**
 * Wrap a route handler with the ordered security, size, disable-switch,
 * rate-limit, and zod validation checks, plus safe 500 logging and headers.
 */
export function withGuard<T>(
  options: GuardOptions<T>,
  handler: GuardHandler<T>,
): (req: Request) => Promise<Response> {
  return async (req: Request): Promise<Response> => {
    try {
      if (req.method !== "POST") {
        return errorResponse("METHOD_NOT_ALLOWED");
      }

      if (!isJsonContentType(req)) {
        return errorResponse("BAD_REQUEST");
      }

      const env = getEnv();
      const origin = req.headers.get("origin");
      if (origin !== null && !buildAllowedOrigins(env).has(origin)) {
        return errorResponse("FORBIDDEN_ORIGIN");
      }

      const contentLengthHeader = req.headers.get("content-length");
      if (contentLengthHeader !== null) {
        const contentLength = Number(contentLengthHeader);
        if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
          return errorResponse("TOO_LARGE");
        }
      }

      const rawBody = await readBodyWithLimit(req, MAX_BODY_BYTES);
      if (rawBody === null) {
        return errorResponse("TOO_LARGE");
      }

      if (options.usesExternal && env.DISABLE_API) {
        return errorResponse("DISABLED");
      }

      const rate = checkRateLimit(options.route, extractClientIp(req));
      if (!rate.ok) {
        return errorResponse("RATE_LIMITED", rate.retryAfterSeconds);
      }

      let json: unknown;
      try {
        json = JSON.parse(rawBody);
      } catch {
        return errorResponse("BAD_REQUEST");
      }

      const parsed = options.schema.safeParse(json);
      if (!parsed.success) {
        return errorResponse("BAD_REQUEST");
      }

      const res = await handler({ data: parsed.data, req });
      return withSecurityHeaders(res);
    } catch {
      log({ route: options.route, code: "INTERNAL" });
      return errorResponse("INTERNAL");
    }
  };
}
