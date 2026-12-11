import { ErrorCodeSchema, ItemSchema, LangSchema } from "@/lib/types";
import type { ErrorCode, Item, Lang } from "@/lib/types";
import type { MessageKey } from "@/i18n/types";
import { z } from "zod";

export const READ_URL = "/api/v1/read";
export const READ_TIMEOUT_MS = 30_000;
export const SAMPLE_IDS = ["vi-01", "vi-02", "vi-03", "vi-04", "vi-05", "vi-06", "vi-07", "vi-08", "vi-09", "vi-10"] as const;

export type ReadSource =
  | { kind: "sample"; sampleId: string }
  | { kind: "image"; mime: "image/jpeg"; base64: string };

export function detectLang(navigatorLanguage: string | undefined): Lang {
  const parsed = LangSchema.safeParse((navigatorLanguage ?? "").slice(0, 2).toLowerCase());
  return parsed.success ? parsed.data : "vi";
}

export type SubmitBlock = "age" | "sample" | "image" | "consent" | "busy";

export function submitBlock(input: {
  ageOk: boolean;
  source: ReadSource | null;
  freeConsent: boolean;
  busy: boolean;
}): SubmitBlock | null {
  if (!input.ageOk) return "age";
  if (input.busy) return "busy";
  if (!input.source) return "sample";
  if (input.source.kind === "image" && !input.freeConsent) return "consent";
  return null;
}

export function buildReadBody(lang: Lang, source: ReadSource, live: boolean) {
  if (source.kind === "sample") {
    return live ? { lang, sampleId: source.sampleId, live: true } : { lang, sampleId: source.sampleId };
  }
  return { lang, image: { mime: source.mime, base64: source.base64 } };
}

export function liveButtonState(input: { liveRemaining: number | null; quotaHit: boolean; busy: boolean }): {
  disabled: boolean;
  reason: "none" | "off";
} {
  const off = input.quotaHit || input.liveRemaining === 0;
  return { disabled: off || input.busy, reason: off ? "off" : "none" };
}

export type ErrorKind = ErrorCode | "TIMEOUT" | "NETWORK";

const ERROR_KEYS: Record<"quota" | "notReport" | "unreadable" | "image" | "rate" | "disabled" | "timeout" | "generic", [MessageKey, MessageKey]> = {
  quota: ["errQuotaT", "errQuotaD"],
  notReport: ["errNotReportT", "errNotReportD"],
  unreadable: ["errUnreadableT", "errUnreadableD"],
  image: ["errImageT", "errImageD"],
  rate: ["errRateT", "errRateD"],
  disabled: ["errDisabledT", "errDisabledD"],
  timeout: ["errTimeoutT", "errTimeoutD"],
  generic: ["errGenericT", "errGenericD"],
};

// Mã lỗi chỉ ánh xạ sang khoá chuỗi; không bao giờ hiện mã thô.
export function errorKeys(kind: ErrorKind): { title: MessageKey; desc: MessageKey } {
  const group = (() => {
    switch (kind) {
      case "QUOTA_EXHAUSTED":
        return "quota";
      case "NOT_A_REPORT":
        return "notReport";
      case "UNREADABLE":
        return "unreadable";
      case "TOO_LARGE":
      case "IMAGE_TYPE":
      case "IMAGE_DIMENSIONS":
        return "image";
      case "RATE_LIMITED":
        return "rate";
      case "DISABLED":
      case "CAPTURE_DISABLED":
        return "disabled";
      case "TIMEOUT":
      case "UPSTREAM_TIMEOUT":
        return "timeout";
      default:
        return "generic";
    }
  })();
  const [title, desc] = ERROR_KEYS[group];
  return { title, desc };
}

const ReadResponseSchema = z.object({
  items: z.array(ItemSchema.omit({ id: true, pageId: true, edited: true })),
  conclusion: z.string().optional(),
  recorded: z.object({ model: z.string(), date: z.string() }).optional(),
  liveRemaining: z.number().int().min(0).optional(),
  liveUnavailable: z.boolean().optional(),
});

export type ReadResult = {
  items: Item[];
  prerecorded: boolean;
  model: string | null;
  recordedAt: string | null;
  liveRemaining: number | null;
  conclusion: string;
  liveUnavailable: boolean;
};

// Giữ nguyên chữ phiếu (value, unit, refRange); chỉ gắn id, pageId, edited.
export function toReadResult(
  data: unknown,
  pageId: string,
  newId: () => string = () => crypto.randomUUID(),
): ReadResult | null {
  const parsed = ReadResponseSchema.safeParse(data);
  if (!parsed.success) return null;
  const d = parsed.data;
  return {
    items: d.items.map((it) => ({ ...it, id: newId(), pageId, edited: false })),
    prerecorded: d.recorded !== undefined,
    model: d.recorded?.model ?? null,
    recordedAt: d.recorded?.date ?? null,
    liveRemaining: d.liveRemaining ?? null,
    conclusion: d.conclusion ?? "",
    liveUnavailable: d.liveUnavailable === true,
  };
}

export function formatRecordedDate(iso: string, lang: Lang): string {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? iso : new Date(t).toLocaleDateString(lang, { timeZone: "UTC" });
}

export type ReadOutcome =
  | { ok: true; result: ReadResult }
  | { ok: false; kind: ErrorKind }
  | { ok: false; blocked: SubmitBlock };

export async function submitRead(input: {
  lang: Lang;
  source: ReadSource | null;
  live: boolean;
  ageOk: boolean;
  freeConsent: boolean;
  busy: boolean;
  pageId: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<ReadOutcome> {
  const blocked = submitBlock(input);
  if (blocked || !input.source) return { ok: false, blocked: blocked ?? "sample" };

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, input.timeoutMs ?? READ_TIMEOUT_MS);
  try {
    const res = await (input.fetchImpl ?? fetch)(READ_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildReadBody(input.lang, input.source, input.live)),
      signal: controller.signal,
    });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const code = ErrorCodeSchema.safeParse((data as { error?: { code?: unknown } } | null)?.error?.code);
      return { ok: false, kind: code.success ? code.data : res.status === 429 ? "RATE_LIMITED" : "INTERNAL" };
    }
    const result = toReadResult(data, input.pageId);
    return result ? { ok: true, result } : { ok: false, kind: "UPSTREAM_BAD_OUTPUT" };
  } catch {
    return { ok: false, kind: timedOut ? "TIMEOUT" : "NETWORK" };
  } finally {
    clearTimeout(timer);
  }
}
