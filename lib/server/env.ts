import { z } from "zod";

const optionalNonEmptyString = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v === "" ? undefined : v));

export const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL_READER: z.string().optional(),
  GEMINI_MODEL_TEXT: z.string().optional(),
  DISABLE_API: z
    .string()
    .optional()
    .transform((v) => v === "1"),
  ENABLE_CAPTURE: z
    .string()
    .optional()
    .transform((v): "0" | "1" => (v === "1" ? "1" : "0")),
  VERCEL_ENV: optionalNonEmptyString,
  VERCEL_URL: optionalNonEmptyString,
  VERCEL_BRANCH_URL: optionalNonEmptyString,
});

export type ServerEnv = z.infer<typeof EnvSchema>;

export function parseEnv(
  raw: Record<string, string | undefined> = process.env,
): ServerEnv {
  return EnvSchema.parse(raw);
}

export function getEnv(): ServerEnv {
  return parseEnv(process.env);
}

export function captureAllowed(
  env: Pick<ServerEnv, "ENABLE_CAPTURE" | "VERCEL_ENV">,
): boolean {
  return env.ENABLE_CAPTURE === "1" && env.VERCEL_ENV === undefined;
}

export const DAILY_LIVE_CALL_BUDGET = 400;

// shortcut: bộ đếm trong bộ nhớ, mất khi máy chủ khởi động lại, nâng cấp khi cần.
let liveCallDay = "";
let liveCallCount = 0;

// Google đặt lại hạn mức lúc nửa đêm giờ Pacific (ADR 0007); en-CA cho dạng YYYY-MM-DD.
const PACIFIC_DAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Consume one slot from the Pacific-time daily live-call budget (400/day). */
export function consumeLiveCall(now: Date = new Date()): boolean {
  const day = PACIFIC_DAY.format(now);
  if (day !== liveCallDay) {
    liveCallDay = day;
    liveCallCount = 0;
  }
  if (liveCallCount >= DAILY_LIVE_CALL_BUDGET) {
    return false;
  }
  liveCallCount += 1;
  return true;
}

function syncLiveDay(now: Date): void {
  const day = PACIFIC_DAY.format(now);
  if (day !== liveCallDay) {
    liveCallDay = day;
    liveCallCount = 0;
  }
}

/** Remaining slots today (estimate: the counter is per instance). */
export function liveCallsRemaining(now: Date = new Date()): number {
  syncLiveDay(now);
  return Math.max(0, DAILY_LIVE_CALL_BUDGET - liveCallCount);
}

/** Google answered 429: treat today's budget as spent. */
export function exhaustLiveCalls(now: Date = new Date()): void {
  syncLiveDay(now);
  liveCallCount = DAILY_LIVE_CALL_BUDGET;
}
