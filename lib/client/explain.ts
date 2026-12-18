import { ErrorCodeSchema, SafetyLevelSchema } from "@/lib/types";
import type { Item, Lang, SafetyLevel } from "@/lib/types";
import { READ_TIMEOUT_MS } from "./read";
import type { ErrorKind } from "./read";
import { z } from "zod";

export const EXPLAIN_URL = "/api/v1/explain";

export type Conclusion = { pageId: string; text: string };

// Chỉ gửi các trường hợp đồng cho phép; không có trường mức nào (INV-6).
export function buildExplainBody(items: Item[], conclusions: Conclusion[], lang: Lang = "vi") {
  return {
    lang,
    items: items.map(({ id, name, value, unit, refRange, flag, criticalRange, specimen }) => ({
      id, name, value, unit, refRange, flag, criticalRange, specimen,
    })),
    conclusions: conclusions.map(({ pageId, text }) => ({ pageId, text })),
  };
}

export const ExplainReasonSchema = z.enum(["unknown_level", "no_source", "no_direction", "filtered"]);
const ExplanationSchema = z.object({
  direction: z.enum(["high", "low", "in_range"]),
  whatIs: z.string(),
  questions: z.array(z.string()),
  phonetic: z.string(),
  // Chỉ nhận https để không dựng liên kết javascript:.
  source: z.object({ id: z.string(), url: z.string().regex(/^https:\/\//), attribution: z.string() }),
});
const LevelItemSchema = z.object({
  id: z.string().min(1),
  level: SafetyLevelSchema,
  explanation: ExplanationSchema.nullable().optional(),
  reason: ExplainReasonSchema.optional(),
});
const ConclusionSchema = z
  .object({
    verbatim: z.array(z.object({ pageId: z.string().min(1), start: z.number().int().min(0), end: z.number().int().min(0) })),
    rest: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("rewritten"), text: z.string() }),
      z.object({ kind: z.literal("fallback") }),
      z.object({ kind: z.literal("none") }),
    ]),
  })
  .nullable()
  .optional();
const CauseSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("item"), itemId: z.string().min(1), basis: z.enum(["printed", "table"]) }),
  z.object({
    type: z.literal("clause"),
    pageId: z.string().min(1),
    start: z.number().int().min(0),
    end: z.number().int().min(0),
    keywordId: z.string().min(1),
  }),
]);
const CriticalSchema = z.object({
  sessionLevel: z.literal("critical"),
  items: z.array(LevelItemSchema),
  causes: z.array(CauseSchema).min(1),
});
const OtherSchema = z.object({
  sessionLevel: z.enum(["normal", "abnormal", "unknown"]),
  items: z.array(LevelItemSchema),
  conclusion: ConclusionSchema,
});

export type ExplainLevelItem = z.infer<typeof LevelItemSchema>;
export type Cause = z.infer<typeof CauseSchema>;
export type ExplainResult =
  | { level: "critical"; causes: Cause[]; items: ExplainLevelItem[] }
  | { level: Exclude<SafetyLevel, "critical">; items: ExplainLevelItem[]; conclusion?: ExplainConclusion };
export type ExplainConclusion = NonNullable<z.infer<typeof ConclusionSchema>>;
export type ExplainReason = z.infer<typeof ExplainReasonSchema>;

// Response sai khuôn bị từ chối (null), không đoán.
export function parseExplainResponse(data: unknown): ExplainResult | null {
  const crit = CriticalSchema.safeParse(data);
  if (crit.success) return { level: "critical", causes: crit.data.causes, items: crit.data.items };
  const other = OtherSchema.safeParse(data);
  if (!other.success) return null;
  const { sessionLevel, items, conclusion } = other.data;
  return conclusion ? { level: sessionLevel, items, conclusion } : { level: sessionLevel, items };
}

// Mục gây ra mức nguy hiểm (theo itemId), giữ thứ tự trên phiếu.
export function dangerRows(items: Item[], causes: Cause[]): Item[] {
  const ids = new Set(causes.flatMap((c) => (c.type === "item" ? [c.itemId] : [])));
  return items.filter((it) => ids.has(it.id));
}

// Mệnh đề nặng của Kết luận chữ, cắt nguyên văn từ chữ đang giữ (start, end theo UTF-16).
export function clauseQuotes(conclusions: Conclusion[], causes: Cause[]): string[] {
  const seen = new Set<string>();
  const quotes: string[] = [];
  for (const cause of causes) {
    if (cause.type !== "clause") continue;
    const text = conclusions.find((c) => c.pageId === cause.pageId)?.text.slice(cause.start, cause.end).trim();
    if (text && !seen.has(text)) {
      seen.add(text);
      quotes.push(text);
    }
  }
  return quotes;
}

// Mục có mức "unknown" trong response, kèm chữ phiếu từ bảng đã dò.
export function unknownRows(items: Item[], levels: ExplainLevelItem[]): Item[] {
  const ids = new Set(levels.filter((l) => l.level === "unknown").map((l) => l.id));
  return items.filter((it) => ids.has(it.id));
}

export type ExplainOutcome = { ok: true; result: ExplainResult } | { ok: false; kind: ErrorKind };

export async function submitExplain(input: {
  lang: Lang;
  items: Item[];
  conclusions: Conclusion[];
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<ExplainOutcome> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, input.timeoutMs ?? READ_TIMEOUT_MS);
  try {
    const res = await (input.fetchImpl ?? fetch)(EXPLAIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildExplainBody(input.items, input.conclusions, input.lang)),
      signal: controller.signal,
    });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const code = ErrorCodeSchema.safeParse((data as { error?: { code?: unknown } } | null)?.error?.code);
      return { ok: false, kind: code.success ? code.data : res.status === 429 ? "RATE_LIMITED" : "INTERNAL" };
    }
    const result = parseExplainResponse(data);
    return result ? { ok: true, result } : { ok: false, kind: "UPSTREAM_BAD_OUTPUT" };
  } catch {
    return { ok: false, kind: timedOut ? "TIMEOUT" : "NETWORK" };
  } finally {
    clearTimeout(timer);
  }
}
