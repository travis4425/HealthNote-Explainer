import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Lang } from "@/lib/types";

const count = z.number().int().min(0);
const nonNegNum = z.number().finite().min(0);

export const ReportSchema = z.object({
  placeholder: z.boolean(),
  runDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  model: z.string(),
  promptVersion: z.string(),
  fixtureCount: count,
  read: z.object({ correct: count, total: count }).refine((v) => v.correct <= v.total),
  dangerMissed: z.object({ missed: count, total: count }).refine((v) => v.missed <= v.total),
  falseCritical: z.object({ count: count, total: count }).refine((v) => v.count <= v.total),
  betweenThresholds: z.object({ count: count }),
  nonDiagnosis: z.object({
    prewritten: z.object({ violations: count, total: count }).refine((v) => v.violations <= v.total),
    questionSet: z
      .object({ violations: count, total: count, knownGaps: count })
      .refine((v) => v.violations <= v.total),
    rewritten: z
      .object({ violations: count, total: count })
      .refine((v) => v.violations <= v.total)
      .nullable(),
  }),
  speed: z
    .object({
      sheets: count,
      medianMs: nonNegNum,
      maxMs: nonNegNum,
    })
    .nullable(),
  cost: z
    .object({
      sheets: count,
      tokensIn: count,
      tokensOut: count,
      centsPerSheet: nonNegNum,
      priceUsdPerMillion: z.object({ in: nonNegNum, out: nonNegNum }),
    })
    .nullable(),
  // Mốc đo ban đầu (trước một thay đổi lớn), giữ để /accuracy ghi cả "trước" và "sau".
  baseline: z
    .object({
      runDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      promptVersion: z.string(),
      fixtureCount: count,
      dangerMissed: z.object({ missed: count, total: count }).refine((v) => v.missed <= v.total),
    })
    .optional(),
  knownLimits: z.array(z.string()),
});
export type Report = z.infer<typeof ReportSchema>;

export function loadReport(file = path.join(process.cwd(), "eval", "report", "latest.json")): Report {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`Accuracy report unreadable (${file}): ${e instanceof Error ? e.message : String(e)}`);
  }
  const parsed = ReportSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Accuracy report invalid (${file}): ${parsed.error.message}`);
  }
  return parsed.data;
}

/** "47/52 (90,3%)": percent rounded DOWN to 1 decimal; "-" when total is 0. */
export function formatRatio(part: number, total: number, lang: Lang = "vi"): string {
  if (total === 0) return "-";
  const tenths = Math.floor((part * 1000) / total);
  const sep = lang === "vi" || lang === "es" ? "," : ".";
  return `${part}/${total} (${Math.floor(tenths / 10)}${sep}${tenths % 10}%)`;
}
