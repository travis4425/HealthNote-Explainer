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

export const SAMPLE_IDS = [
  "vi-01",
  "vi-02",
  "vi-03",
  "vi-04",
  "vi-05",
  "vi-06",
  "vi-07",
  "vi-08",
  "vi-09",
  "vi-10",
  "vi-11",
  "vi-12",
  "vi-13",
  "vi-14",
  "vi-15",
  "vi-16",
  "vi-17",
  "vi-18",
  "vi-19",
  "en-06",
  "ja-06",
  "en-01",
  "en-02",
  "en-03",
  "en-04",
  "en-05",
  "ja-01",
  "ja-02",
  "ja-03",
  "ja-04",
  "ja-05",
] as const;
export const SampleIdSchema = z.enum(SAMPLE_IDS);
export type SampleId = z.infer<typeof SampleIdSchema>;

export const ImageMimeSchema = z.enum(["image/jpeg", "image/png"]);
export type ImageMime = z.infer<typeof ImageMimeSchema>;

export const MAX_IMAGE_BASE64_CHARS = 3_000_000;

export const ReadSampleRequestSchema = z
  .object({
    lang: LangSchema,
    sampleId: SampleIdSchema,
    live: z.boolean().optional(),
  })
  .strict();

export const ReadImageRequestSchema = z
  .object({
    lang: LangSchema,
    image: z
      .object({
        mime: ImageMimeSchema,
        base64: z.string().min(1).max(MAX_IMAGE_BASE64_CHARS),
      })
      .strict(),
  })
  .strict();

export const ReadRequestSchema = z.union([
  ReadSampleRequestSchema,
  ReadImageRequestSchema,
]);
export type ReadRequest = z.infer<typeof ReadRequestSchema>;

export const ReadItemSchema = z.object({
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
});
export type ReadItem = z.infer<typeof ReadItemSchema>;

export const ReadKindSchema = z.enum(["report", "not_report", "unreadable"]);
export type ReadKind = z.infer<typeof ReadKindSchema>;

export const ReadModelOutputSchema = z.object({
  kind: ReadKindSchema,
  items: z.array(ReadItemSchema).max(120),
  conclusion: z.string().max(4000),
});
export type ReadModelOutput = z.infer<typeof ReadModelOutputSchema>;

export const ExplainItemSchema = z.object({
  id: z.string().min(1).max(200),
  name: z.string().max(200),
  value: z.string().max(200),
  unit: z.string().max(200).nullable(),
  refRange: z.string().max(200).nullable(),
  flag: z.string().max(200).nullable(),
  criticalRange: z.string().max(200).nullable(),
  specimen: SpecimenSchema,
});
export type ExplainItem = z.infer<typeof ExplainItemSchema>;

export const ExplainConclusionSchema = z.object({
  pageId: z.string().min(1).max(200),
  text: z.string().max(4000),
});
export type ExplainConclusion = z.infer<typeof ExplainConclusionSchema>;

export const ExplainRequestSchema = z.object({
  lang: LangSchema,
  items: z.array(ExplainItemSchema).max(480),
  conclusions: z.array(ExplainConclusionSchema).max(4).default([]),
});
export type ExplainRequest = z.infer<typeof ExplainRequestSchema>;

export const DirectionSchema = z.enum(["high", "low", "in_range"]);
export const ExplainReasonSchema = z.enum([
  "unknown_level",
  "no_source",
  "no_direction",
  "filtered",
]);

export const ExplanationSchema = z.object({
  direction: DirectionSchema,
  whatIs: z.string(),
  questions: z.array(z.string()),
  phonetic: z.string(),
  source: z.object({
    id: z.string(),
    url: z.string(),
    attribution: z.string(),
  }),
});

export const ExplainNonCriticalItemSchema = z.union([
  z.object({
    id: z.string(),
    level: SafetyLevelSchema,
    explanation: ExplanationSchema,
  }),
  z.object({
    id: z.string(),
    level: SafetyLevelSchema,
    explanation: z.null(),
    reason: ExplainReasonSchema,
  }),
]);

export const ExplainCauseSchema = z.union([
  z.object({
    type: z.literal("item"),
    itemId: z.string(),
    basis: z.enum(["printed", "table"]),
  }),
  z.object({
    type: z.literal("clause"),
    pageId: z.string(),
    start: z.number().int().nonnegative(),
    end: z.number().int().nonnegative(),
    keywordId: z.string(),
  }),
]);

export const ExplainConclusionResponseSchema = z.object({
  verbatim: z.array(
    z.object({
      pageId: z.string(),
      start: z.number().int().nonnegative(),
      end: z.number().int().nonnegative(),
    }),
  ),
  rest: z.union([
    z.object({ kind: z.literal("rewritten"), text: z.string() }),
    z.object({ kind: z.literal("fallback") }),
    z.object({ kind: z.literal("none") }),
  ]),
});

export const ExplainResponseSchema = z.union([
  z.object({
    sessionLevel: z.literal("critical"),
    items: z.array(z.object({ id: z.string(), level: SafetyLevelSchema })),
    causes: z.array(ExplainCauseSchema),
  }),
  z.object({
    sessionLevel: z.enum(["normal", "abnormal", "unknown"]),
    items: z.array(ExplainNonCriticalItemSchema),
    conclusion: ExplainConclusionResponseSchema.nullable(),
  }),
]);
export type ExplainResponse = z.infer<typeof ExplainResponseSchema>;
