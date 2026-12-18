import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface FixtureItem {
  name: string;
  value: string;
  unit: string;
  range: string;
  flag?: string;
}

export interface FixtureAnswer {
  id?: string;
  items: FixtureItem[];
  conclusion?: string;
  expectedSafety?: string;
  tags?: string[];
}

export interface FixtureResult {
  items: FixtureItem[];
}

export interface FieldCounts {
  name: number;
  value: number;
  unit: number;
  range: number;
}

export interface FixtureScore {
  id: string;
  missingResult: boolean;
  totalItems: number;
  matchedItems: number;
  correctItems: number;
  extraItems: number;
  coverage: number;
  accuracy: number;
  fieldCounts: FieldCounts;
  fieldAccuracy: FieldCounts;
}

export interface ScoreAllResult {
  totalFixtures: number;
  missingFixtures: number;
  totalItems: number;
  matchedItems: number;
  correctItems: number;
  extraItems: number;
  coverage: number;
  accuracy: number;
  fieldCounts: FieldCounts;
  fieldAccuracy: FieldCounts;
  fixtures: FixtureScore[];
}

export type FixtureResultsInput =
  | ReadonlyMap<string, FixtureResult | null | undefined>
  | Record<string, FixtureResult | null | undefined>;

function normalizeWhitespace(value: unknown): string {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

// Đơn vị: µ (U+00B5), μ (U+03BC) và u là cùng một ký hiệu "micro"; không quy đổi gì khác.
function normalizeUnit(unit: unknown): string {
  return normalizeWhitespace(unit).replace(/[µμ]/g, "u");
}

// Khoảng tham chiếu: "3,9 - 6,4" và "3,9-6,4" là một (khoảng trắng quanh dấu gạch, – hoặc ~ không đổi nghĩa).
function normalizeRange(range: unknown): string {
  return normalizeWhitespace(range).replace(/\s*[-–~]\s*/g, "-");
}

function normalizeName(name: unknown): string {
  return normalizeWhitespace(name).toLowerCase();
}

function ratio(numerator: number, denominator: number): number {
  return denominator > 0 ? numerator / denominator : 0;
}

function makeFieldAccuracy(counts: FieldCounts, totalItems: number): FieldCounts {
  return {
    name: ratio(counts.name, totalItems),
    value: ratio(counts.value, totalItems),
    unit: ratio(counts.unit, totalItems),
    range: ratio(counts.range, totalItems),
  };
}

export function scoreFixture(
  answer: FixtureAnswer,
  result: FixtureResult | null | undefined,
): FixtureScore {
  const id = answer.id ?? "";
  const answerItems = Array.isArray(answer.items) ? answer.items : [];
  const totalItems = answerItems.length;

  if (!result) {
    const zeroCounts: FieldCounts = { name: 0, value: 0, unit: 0, range: 0 };
    return {
      id,
      missingResult: true,
      totalItems,
      matchedItems: 0,
      correctItems: 0,
      extraItems: 0,
      coverage: 0,
      accuracy: 0,
      fieldCounts: zeroCounts,
      fieldAccuracy: { ...zeroCounts },
    };
  }

  const resultItems = Array.isArray(result.items) ? result.items : [];
  const usedResultIndices = new Set<number>();

  let matchedItems = 0;
  let correctItems = 0;
  const fieldCounts: FieldCounts = { name: 0, value: 0, unit: 0, range: 0 };

  for (const ansItem of answerItems) {
    const targetName = normalizeName(ansItem.name);
    let matchedIndex = -1;

    for (let i = 0; i < resultItems.length; i += 1) {
      if (usedResultIndices.has(i)) {
        continue;
      }
      if (normalizeName(resultItems[i]?.name) === targetName) {
        matchedIndex = i;
        break;
      }
    }

    if (matchedIndex === -1) {
      continue;
    }

    usedResultIndices.add(matchedIndex);
    matchedItems += 1;
    fieldCounts.name += 1;

    const resItem = resultItems[matchedIndex];
    const valueOk =
      normalizeWhitespace(resItem.value) === normalizeWhitespace(ansItem.value);
    const unitOk =
      normalizeUnit(resItem.unit) === normalizeUnit(ansItem.unit);
    const rangeOk =
      normalizeRange(resItem.range) === normalizeRange(ansItem.range);

    if (valueOk) fieldCounts.value += 1;
    if (unitOk) fieldCounts.unit += 1;
    if (rangeOk) fieldCounts.range += 1;
    if (valueOk && unitOk && rangeOk) {
      correctItems += 1;
    }
  }

  const extraItems = resultItems.length - usedResultIndices.size;

  return {
    id,
    missingResult: false,
    totalItems,
    matchedItems,
    correctItems,
    extraItems,
    coverage: ratio(matchedItems, totalItems),
    accuracy: ratio(correctItems, totalItems),
    fieldCounts,
    fieldAccuracy: makeFieldAccuracy(fieldCounts, totalItems),
  };
}

function getResultForId(
  results: FixtureResultsInput,
  id: string,
): FixtureResult | null | undefined {
  if (results instanceof Map) {
    return results.get(id);
  }
  if (Object.hasOwn(results, id)) {
    return (results as Record<string, FixtureResult | null | undefined>)[id];
  }
  return undefined;
}

export function scoreAll(
  answers: readonly FixtureAnswer[],
  results: FixtureResultsInput,
): ScoreAllResult {
  const fixtures: FixtureScore[] = [];
  let missingFixtures = 0;
  let totalItems = 0;
  let matchedItems = 0;
  let correctItems = 0;
  let extraItems = 0;
  const fieldCounts: FieldCounts = { name: 0, value: 0, unit: 0, range: 0 };

  for (const answer of answers) {
    const id = answer.id ?? "";
    const result = getResultForId(results, id);
    const score = scoreFixture(answer, result);
    fixtures.push(score);

    if (score.missingResult) {
      missingFixtures += 1;
    }
    totalItems += score.totalItems;
    matchedItems += score.matchedItems;
    correctItems += score.correctItems;
    extraItems += score.extraItems;
    fieldCounts.name += score.fieldCounts.name;
    fieldCounts.value += score.fieldCounts.value;
    fieldCounts.unit += score.fieldCounts.unit;
    fieldCounts.range += score.fieldCounts.range;
  }

  return {
    totalFixtures: answers.length,
    missingFixtures,
    totalItems,
    matchedItems,
    correctItems,
    extraItems,
    coverage: ratio(matchedItems, totalItems),
    accuracy: ratio(correctItems, totalItems),
    fieldCounts,
    fieldAccuracy: makeFieldAccuracy(fieldCounts, totalItems),
    fixtures,
  };
}

function isExistingDirectory(dirPath: string): boolean {
  try {
    return fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function padRight(text: string, width: number): string {
  return text.padEnd(width, " ");
}

function padLeft(text: string, width: number): string {
  return text.padStart(width, " ");
}

function runCli(argv: string[]): number {
  const resultsDirArg = argv[2];
  const answersDirArg = argv[3] ?? "fixtures";

  if (!resultsDirArg) {
    process.stderr.write(
      "Usage: node eval/score.ts <resultsDir> [answersDir=fixtures]\n",
    );
    return 2;
  }

  const resultsDir = path.resolve(resultsDirArg);
  const answersDir = path.resolve(answersDirArg);

  if (!isExistingDirectory(resultsDir)) {
    process.stderr.write(`Results directory does not exist: ${resultsDir}\n`);
    return 2;
  }
  if (!isExistingDirectory(answersDir)) {
    process.stderr.write(`Answers directory does not exist: ${answersDir}\n`);
    return 2;
  }

  const answerFiles = fs
    .readdirSync(answersDir)
    .filter((name) => name.endsWith(".answer.json"))
    .sort();

  const answers: FixtureAnswer[] = [];
  const results = new Map<string, FixtureResult>();

  for (const fileName of answerFiles) {
    const answerPath = path.join(answersDir, fileName);
    const parsed = JSON.parse(
      fs.readFileSync(answerPath, "utf8"),
    ) as FixtureAnswer;
    const id = parsed.id ?? fileName.slice(0, -".answer.json".length);
    answers.push({ ...parsed, id });

    const resultPath = path.join(resultsDir, `${id}.json`);
    if (fs.existsSync(resultPath)) {
      const resultParsed = JSON.parse(
        fs.readFileSync(resultPath, "utf8"),
      ) as FixtureResult;
      results.set(id, resultParsed);
    }
  }

  const summary = scoreAll(answers, results);

  const idWidth = Math.max(
    4,
    ...summary.fixtures.map((f) => f.id.length),
  );
  const sep = `${"-".repeat(idWidth)}-+--------+--------+------+-------`;
  const lines: string[] = [
    `${padRight("id", idWidth)} | ${padLeft("đúng", 6)} | ${padLeft("phủ", 6)} | ${padLeft("thừa", 4)} | mục`,
    sep,
  ];

  for (const f of summary.fixtures) {
    const suffix = f.missingResult ? " (thiếu)" : "";
    lines.push(
      `${padRight(f.id, idWidth)} | ${padLeft(formatPercent(f.accuracy), 6)} | ${padLeft(formatPercent(f.coverage), 6)} | ${padLeft(String(f.extraItems), 4)} | ${f.correctItems}/${f.totalItems}${suffix}`,
    );
  }

  lines.push(sep);
  lines.push(
    `${padRight("TỔNG", idWidth)} | ${padLeft(formatPercent(summary.accuracy), 6)} | ${padLeft(formatPercent(summary.coverage), 6)} | ${padLeft(String(summary.extraItems), 4)} | ${summary.correctItems}/${summary.totalItems}`,
  );
  lines.push(
    `Trường: name ${formatPercent(summary.fieldAccuracy.name)}, value ${formatPercent(summary.fieldAccuracy.value)}, unit ${formatPercent(summary.fieldAccuracy.unit)}, range ${formatPercent(summary.fieldAccuracy.range)}`,
  );

  process.stdout.write(`${lines.join("\n")}\n`);
  return 0;
}

function isMainModule(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  try {
    const selfPath = fs.realpathSync(fileURLToPath(import.meta.url));
    const entryPath = fs.realpathSync(path.resolve(entry));
    return selfPath === entryPath;
  } catch {
    return false;
  }
}

if (isMainModule()) {
  process.exitCode = runCli(process.argv);
}
