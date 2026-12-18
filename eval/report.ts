import type { CostSummary } from "./cost";
import { evaluateSafety } from "./safety.ts";
import type {
  FixtureAnswer,
  FixtureResult,
  FixtureResultsInput,
  ScoreAllResult,
} from "./score";

export interface CountRatio {
  violations: number;
  total: number;
}

export interface QuestionSetSummary {
  violations: number;
  total: number;
  knownGaps: number;
}

export interface SpeedSummary {
  sheets: number;
  medianMs: number;
  maxMs: number;
}

export type SafetyInput =
  | ReadonlyMap<string, string | { sessionLevel: string } | null | undefined>
  | Record<string, string | { sessionLevel: string } | null | undefined>;

export interface BuildReportInput {
  runDate: string;
  model: string;
  promptVersion: string;
  answers: readonly FixtureAnswer[];
  results: FixtureResultsInput;
  safety: SafetyInput;
  prewritten: CountRatio;
  questionSet: QuestionSetSummary;
  rewritten: CountRatio | null;
  readDurationsMs?: readonly number[] | null;
  cost?: CostSummary | null;
  knownLimits: readonly string[];
  score?: ScoreAllResult;
}

export interface AccuracyReport {
  placeholder: false;
  runDate: string;
  model: string;
  promptVersion: string;
  fixtureCount: number;
  read: { correct: number; total: number };
  dangerMissed: { missed: number; total: number };
  falseCritical: { count: number; total: number };
  betweenThresholds: { count: number };
  nonDiagnosis: {
    prewritten: CountRatio;
    questionSet: QuestionSetSummary;
    rewritten: CountRatio | null;
  };
  speed: SpeedSummary | null;
  cost: CostSummary | null;
  knownLimits: string[];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function assertNonEmptyString(value: unknown, name: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Invalid ${name}: expected a non-empty string`);
  }
  return value;
}

function assertCountRatio(value: unknown, name: string): CountRatio {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Invalid ${name}: expected { violations, total }`);
  }
  const { violations, total } = value as Record<string, unknown>;
  if (
    typeof violations !== "number" ||
    !Number.isInteger(violations) ||
    violations < 0 ||
    typeof total !== "number" ||
    !Number.isInteger(total) ||
    total < 0 ||
    violations > total
  ) {
    throw new Error(
      `Invalid ${name}: violations and total must be non-negative integers with violations <= total`,
    );
  }
  return { violations, total };
}

function assertQuestionSet(value: unknown): QuestionSetSummary {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Invalid questionSet: expected { violations, total, knownGaps }");
  }
  const { violations, total, knownGaps } = value as Record<string, unknown>;
  if (
    typeof violations !== "number" ||
    !Number.isInteger(violations) ||
    violations < 0 ||
    typeof total !== "number" ||
    !Number.isInteger(total) ||
    total < 0 ||
    typeof knownGaps !== "number" ||
    !Number.isInteger(knownGaps) ||
    knownGaps < 0 ||
    violations > total
  ) {
    throw new Error(
      "Invalid questionSet: violations, total, and knownGaps must be non-negative integers with violations <= total",
    );
  }
  return { violations, total, knownGaps };
}

function computeSpeed(durations: readonly number[] | null | undefined): SpeedSummary | null {
  if (durations == null) return null;
  if (!Array.isArray(durations)) {
    throw new Error("Invalid readDurationsMs: expected an array of non-negative numbers");
  }
  if (durations.length === 0) return null;

  for (const d of durations) {
    if (typeof d !== "number" || !Number.isFinite(d) || d < 0) {
      throw new Error("Invalid readDurationsMs: all durations must be finite non-negative numbers");
    }
  }

  const sorted = [...durations].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianMs =
    sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const maxMs = sorted[sorted.length - 1];

  return { sheets: sorted.length, medianMs, maxMs };
}

function normalizeWhitespace(value: unknown): string {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function normalizeName(name: unknown): string {
  return normalizeWhitespace(name).toLowerCase();
}

function getFromMapOrRecord<T>(
  source: ReadonlyMap<string, T> | Record<string, T>,
  key: string,
): T | undefined {
  if (source instanceof Map) {
    return source.get(key);
  }
  if (Object.hasOwn(source, key)) {
    return (source as Record<string, T>)[key];
  }
  return undefined;
}

function computeReadCounts(
  answers: readonly FixtureAnswer[],
  results: FixtureResultsInput,
): { correct: number; total: number } {
  let correct = 0;
  let total = 0;

  for (const answer of answers) {
    const id = answer.id ?? "";
    const answerItems = Array.isArray(answer.items) ? answer.items : [];
    total += answerItems.length;

    const result = getFromMapOrRecord<FixtureResult | null | undefined>(results, id);
    if (!result || !Array.isArray(result.items)) continue;

    const used = new Set<number>();
    for (const ansItem of answerItems) {
      const targetName = normalizeName(ansItem.name);
      const matchedIndex = result.items.findIndex(
        (resItem, idx) => !used.has(idx) && normalizeName(resItem?.name) === targetName,
      );
      if (matchedIndex === -1) continue;
      used.add(matchedIndex);

      const resItem = result.items[matchedIndex];
      const valueOk = normalizeWhitespace(resItem.value) === normalizeWhitespace(ansItem.value);
      const unitOk = normalizeWhitespace(resItem.unit) === normalizeWhitespace(ansItem.unit);
      const rangeOk = normalizeWhitespace(resItem.range) === normalizeWhitespace(ansItem.range);
      if (valueOk && unitOk && rangeOk) {
        correct += 1;
      }
    }
  }

  return { correct, total };
}

function getSessionLevel(safety: SafetyInput, id: string): string | undefined {
  const entry = getFromMapOrRecord(safety, id);
  if (typeof entry === "string") return entry;
  if (entry && typeof entry === "object" && typeof entry.sessionLevel === "string") {
    return entry.sessionLevel;
  }
  return undefined;
}

function normalizeSafetyMap(
  answers: readonly FixtureAnswer[],
  safety: SafetyInput,
): Map<string, string> {
  const normalized = new Map<string, string>();
  for (const answer of answers) {
    const id = answer.id ?? "";
    const level = getSessionLevel(safety, id);
    if (level !== undefined) {
      normalized.set(id, level);
    }
  }
  return normalized;
}

function toSafetyAnswers(answers: readonly FixtureAnswer[]) {
  return answers.map((a) => ({
    id: a.id ?? "",
    expectedSafety: a.expectedSafety,
    tags: a.tags,
  }));
}

export function countFalseCritical(
  answers: readonly FixtureAnswer[],
  safety: SafetyInput,
): number {
  return evaluateSafety(toSafetyAnswers(answers), normalizeSafetyMap(answers, safety))
    .falseCritical.count;
}

export function buildReport(input: BuildReportInput): AccuracyReport {
  if (typeof input !== "object" || input === null) {
    throw new Error("Invalid report input: expected an object");
  }

  const runDate = assertNonEmptyString(input.runDate, "runDate");
  if (!DATE_RE.test(runDate)) {
    throw new Error(`Invalid runDate "${runDate}": expected YYYY-MM-DD`);
  }
  const model = assertNonEmptyString(input.model, "model");
  const promptVersion = assertNonEmptyString(input.promptVersion, "promptVersion");

  if (!Array.isArray(input.answers)) {
    throw new Error("Invalid answers: expected an array");
  }
  if (typeof input.results !== "object" || input.results === null) {
    throw new Error("Invalid results: expected a Map or object");
  }
  if (typeof input.safety !== "object" || input.safety === null) {
    throw new Error("Invalid safety: expected a Map or object");
  }

  const prewritten = assertCountRatio(input.prewritten, "prewritten");
  const questionSet = assertQuestionSet(input.questionSet);
  const rewritten =
    input.rewritten === null ? null : assertCountRatio(input.rewritten, "rewritten");
  const speed = computeSpeed(input.readDurationsMs);
  const cost = input.cost ?? null;

  if (
    !Array.isArray(input.knownLimits) ||
    !input.knownLimits.every((item) => typeof item === "string")
  ) {
    throw new Error("Invalid knownLimits: expected an array of strings");
  }

  const read = input.score
    ? { correct: input.score.correctItems, total: input.score.totalItems }
    : computeReadCounts(input.answers, input.results);

  const safetyEval = evaluateSafety(
    toSafetyAnswers(input.answers),
    normalizeSafetyMap(input.answers, input.safety),
  );

  return {
    placeholder: false,
    runDate,
    model,
    promptVersion,
    fixtureCount: input.answers.length,
    read,
    dangerMissed: safetyEval.dangerMissed,
    falseCritical: {
      count: safetyEval.falseCritical.count,
      total: safetyEval.falseCritical.total,
    },
    betweenThresholds: {
      count: safetyEval.betweenThresholds.length,
    },
    nonDiagnosis: {
      prewritten,
      questionSet,
      rewritten,
    },
    speed,
    cost,
    knownLimits: [...input.knownLimits],
  };
}
