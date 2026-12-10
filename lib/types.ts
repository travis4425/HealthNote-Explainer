import { z } from "zod";

export const LangSchema = z.enum(["vi", "en", "ja", "zh", "es"]);
export type Lang = z.infer<typeof LangSchema>;

export const SafetyLevelSchema = z.enum([
  "normal",
  "abnormal",
  "critical",
  "unknown",
]);
export type SafetyLevel = z.infer<typeof SafetyLevelSchema>;

export const SpecimenSchema = z.enum(["blood", "urine", "other", "unknown"]);
export type Specimen = z.infer<typeof SpecimenSchema>;

export const ItemSchema = z.object({
  id: z.string().min(1).max(200),
  pageId: z.string().min(1).max(200),
  name: z.string().max(200),
  value: z.string().max(200),
  unit: z.string().max(200).nullable(),
  refRange: z.string().max(200).nullable(),
  flag: z.string().max(200).nullable(),
  criticalRange: z.string().max(200).nullable(),
  specimen: SpecimenSchema,
  confidence: z.number().min(0).max(1),
  box: z
    .tuple([
      z.number().min(0).max(1),
      z.number().min(0).max(1),
      z.number().min(0).max(1),
      z.number().min(0).max(1),
    ])
    .optional(),
  edited: z.boolean(),
});
export type Item = z.infer<typeof ItemSchema>;

export const ErrorCodeSchema = z.enum([
  "BAD_REQUEST",
  "FORBIDDEN_ORIGIN",
  "CAPTURE_DISABLED",
  "METHOD_NOT_ALLOWED",
  "TOO_LARGE",
  "IMAGE_TYPE",
  "IMAGE_DIMENSIONS",
  "NOT_A_REPORT",
  "UNREADABLE",
  "RATE_LIMITED",
  "QUOTA_EXHAUSTED",
  "UPSTREAM_ERROR",
  "UPSTREAM_BAD_OUTPUT",
  "DISABLED",
  "UPSTREAM_TIMEOUT",
  "INTERNAL",
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ErrorBodySchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    retryable: z.boolean(),
  }),
});
export type ErrorBody = z.infer<typeof ErrorBodySchema>;
