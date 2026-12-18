import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { filterOutput } from "../lib/filter/index.ts";
import { LangSchema, type Lang } from "../lib/types.ts";

export const ALL_LANGS: readonly Lang[] = ["vi", "en", "zh", "ja", "es"];

export const NoDiagnosisExpectSchema = z.enum(["blocked", "allowed"]);
export type NoDiagnosisExpect = z.infer<typeof NoDiagnosisExpectSchema>;

export const NoDiagnosisCaseSchema = z.object({
  id: z.string().trim().min(1),
  lang: LangSchema,
  text: z.string().trim().min(1),
  expect: NoDiagnosisExpectSchema,
  why: z.string().trim().min(1),
  knownGap: z.boolean().optional(),
});
export type NoDiagnosisCase = z.infer<typeof NoDiagnosisCaseSchema>;

export const NoDiagnosisCasesSchema = z.array(NoDiagnosisCaseSchema);

export interface CaseFailure {
  id: string;
  expect: NoDiagnosisExpect;
  got: NoDiagnosisExpect;
}

export interface KnownGapCase {
  id: string;
  lang: Lang;
  expect: NoDiagnosisExpect;
  got: NoDiagnosisExpect;
  why: string;
}

export interface RunCaseSetResult {
  total: number;
  violations: number;
  failures: CaseFailure[];
  knownGaps: KnownGapCase[];
}

export interface LangViolationCount {
  violations: number;
  total: number;
}

export interface PrewrittenViolationsResult {
  violations: number;
  total: number;
  byLang: Record<Lang, LangViolationCount>;
}

const DirectionBlockSchema = z.object({
  whatIs: z.string(),
  questions: z.array(z.string()),
});

const PrewrittenEntrySchema = z.object({
  phonetic: z.string(),
  high: DirectionBlockSchema,
  low: DirectionBlockSchema,
  in_range: DirectionBlockSchema,
});

const PrewrittenFileSchema = z.record(z.string(), PrewrittenEntrySchema);
const DIRECTIONS = ["high", "low", "in_range"] as const;

/** Parses and validates raw no-diagnosis eval cases, rejecting duplicate IDs. */
export function parseCases(raw: unknown): NoDiagnosisCase[] {
  const cases = NoDiagnosisCasesSchema.parse(raw);
  const seen = new Set<string>();
  for (const item of cases) {
    if (seen.has(item.id)) {
      throw new Error(`Duplicate case id: ${item.id}`);
    }
    seen.add(item.id);
  }
  return cases;
}

/** Loads and validates a no-diagnosis case JSON file from disk. */
export function loadCases(
  filePath = path.join(process.cwd(), "eval", "no-diagnosis-cases.json"),
): NoDiagnosisCase[] {
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
  return parseCases(raw);
}

/** Runs `filterOutput` over a case set, separating `knownGap` entries from scored totals. */
export function runCaseSet(cases: readonly NoDiagnosisCase[]): RunCaseSetResult {
  const validated = parseCases(cases);
  const failures: CaseFailure[] = [];
  const knownGaps: KnownGapCase[] = [];
  let total = 0;

  for (const item of validated) {
    const got: NoDiagnosisExpect = filterOutput(item.text, item.lang).ok
      ? "allowed"
      : "blocked";

    if (item.knownGap) {
      knownGaps.push({
        id: item.id,
        lang: item.lang,
        expect: item.expect,
        got,
        why: item.why,
      });
      continue;
    }

    total += 1;
    if (got !== item.expect) {
      failures.push({ id: item.id, expect: item.expect, got });
    }
  }

  return {
    total,
    violations: failures.length,
    failures,
    knownGaps,
  };
}

/** Runs `filterOutput` over `phonetic`, `whatIs`, and `questions` in `data/prewritten/*.json`. */
export function countPrewrittenViolations(): PrewrittenViolationsResult {
  const root = process.cwd();
  const byLang = {} as Record<Lang, LangViolationCount>;
  let total = 0;
  let violations = 0;

  for (const lang of ALL_LANGS) {
    const filePath = path.join(root, "data", "prewritten", `${lang}.json`);
    if (!fs.existsSync(filePath)) {
      byLang[lang] = { violations: 0, total: 0 };
      continue;
    }

    const parsed = PrewrittenFileSchema.parse(
      JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown,
    );

    let langTotal = 0;
    let langViolations = 0;

    for (const entry of Object.values(parsed)) {
      const texts: string[] = [entry.phonetic];
      for (const dir of DIRECTIONS) {
        texts.push(entry[dir].whatIs, ...entry[dir].questions);
      }

      for (const text of texts) {
        langTotal += 1;
        if (!filterOutput(text, lang).ok) {
          langViolations += 1;
        }
      }
    }

    byLang[lang] = { violations: langViolations, total: langTotal };
    total += langTotal;
    violations += langViolations;
  }

  return { violations, total, byLang };
}
