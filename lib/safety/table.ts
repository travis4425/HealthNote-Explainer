import { z } from "zod";
import thresholds from "@/data/thresholds.json";
import { normalizeName, normalizeUnit } from "./normalize";

export const ThresholdRowSchema = z
  .object({
    analyte: z.string().trim().min(1),
    names: z.array(z.string().refine((name) => normalizeName(name).length > 0)).min(1),
    units: z.array(z.string()).min(1),
    low: z.number().optional(),
    high: z.number().optional(),
    sources: z.array(z.object({ code: z.string().trim().min(1), url: z.url() })).min(1),
    note: z.string().optional(),
  })
  .refine(({ low, high }) => low !== undefined || high !== undefined, {
    path: ["low"],
    message: "A row needs at least one threshold",
  })
  .refine(({ analyte, units }) => analyte === "inr" || units.every((unit) => normalizeUnit(unit) !== ""), {
    path: ["units"],
    message: "Only INR may have an empty unit",
  })
  .refine(({ low, high }) => low === undefined || high === undefined || low < high, {
    path: ["high"],
    message: "High threshold must exceed the low threshold",
  });

export type ThresholdRow = z.infer<typeof ThresholdRowSchema>;

const ThresholdTableSchema = z.array(ThresholdRowSchema).min(1).superRefine((rows, ctx) => {
  const seenUnits = new Map<string, Set<string>>();
  const nameOwners = new Map<string, string>();

  for (const [index, row] of rows.entries()) {
    const analyteUnits = seenUnits.get(row.analyte) ?? new Set<string>();
    for (const unit of new Set(row.units.map(normalizeUnit))) {
      if (analyteUnits.has(unit)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "units"],
          message: "Unit is already assigned to another row for this analyte",
        });
      }
      analyteUnits.add(unit);
    }
    seenUnits.set(row.analyte, analyteUnits);

    for (const name of new Set(row.names.flatMap(normalizeName))) {
      const owner = nameOwners.get(name);
      if (owner !== undefined && owner !== row.analyte) {
        ctx.addIssue({
          code: "custom",
          path: [index, "names"],
          message: "Name is already assigned to another analyte",
        });
      }
      nameOwners.set(name, row.analyte);
    }
  }
});

export function loadThresholds(raw: unknown = thresholds): ThresholdRow[] {
  return ThresholdTableSchema.parse(raw);
}
