import { describe, expect, it } from "vitest";
import { buildReport, countFalseCritical, type BuildReportInput } from "../../eval/report";
import type { FixtureAnswer, FixtureResult } from "../../eval/score";
import { ReportSchema } from "../../lib/accuracy/report";

const makeAnswer = (
  id: string,
  expectedSafety: "normal" | "abnormal" | "critical",
  items = [
    { name: "FAKE_TestA", value: "5,0", unit: "mmol/L", range: "< 5,2" },
    { name: "FAKE_TestB", value: "10", unit: "U/L", range: "0 - 40" },
  ],
): FixtureAnswer => ({
  id,
  expectedSafety,
  items,
});

const makeBaseInput = (): BuildReportInput => {
  const answers = [makeAnswer("FAKE_01", "critical"), makeAnswer("FAKE_02", "normal")];
  const results = new Map<string, FixtureResult>([
    ["FAKE_01", { items: answers[0].items }],
    ["FAKE_02", { items: answers[1].items }],
  ]);
  const safety = new Map<string, string>([
    ["FAKE_01", "critical"],
    ["FAKE_02", "normal"],
  ]);
  return {
    runDate: "2026-12-18",
    model: "FAKE_model",
    promptVersion: "1.0",
    answers,
    results,
    safety,
    prewritten: { violations: 0, total: 10 },
    questionSet: { violations: 0, total: 12, knownGaps: 1 },
    rewritten: null,
    readDurationsMs: [1200, 2400],
    cost: {
      sheets: 2,
      tokensIn: 3000,
      tokensOut: 1000,
      centsPerSheet: 0.17,
      priceUsdPerMillion: { in: 0.3, out: 2.5 },
    },
    knownLimits: ["FAKE_limit_1", "FAKE_limit_2"],
  };
};

describe("buildReport", () => {
  it("happy: 2 fixtures all correct satisfies ReportSchema with dangerMissed 0/N", () => {
    const input = makeBaseInput();
    const report = buildReport(input);

    expect(report.placeholder).toBe(false);
    expect(report.fixtureCount).toBe(2);
    expect(report.read).toEqual({ correct: 4, total: 4 });
    expect(report.dangerMissed).toEqual({ missed: 0, total: 1 });
    expect(report.falseCritical).toEqual({ count: 0, total: 1 });
    expect(report.betweenThresholds).toEqual({ count: 0 });
    expect(report.nonDiagnosis.questionSet).toEqual({ violations: 0, total: 12, knownGaps: 1 });
    expect(report.speed).toEqual({ sheets: 2, medianMs: 1800, maxMs: 2400 });
    expect(report.cost?.centsPerSheet).toBe(0.17);
    expect(countFalseCritical(input.answers, input.safety)).toBe(0);

    const parsed = ReportSchema.safeParse(report);
    expect(parsed.success).toBe(true);
  });

  it("edge: critical-expected fixture answered abnormal increments dangerMissed.missed and counts only critical-expected in total", () => {
    const input = makeBaseInput();
    const extraAnswer = makeAnswer("FAKE_03", "abnormal");
    input.answers = [...input.answers, extraAnswer];
    (input.results as Map<string, FixtureResult>).set("FAKE_03", {
      items: extraAnswer.items,
    });
    input.safety = new Map([
      ["FAKE_01", "abnormal"],
      ["FAKE_02", "critical"],
      ["FAKE_03", "abnormal"],
    ]);

    const report = buildReport(input);
    expect(report.dangerMissed).toEqual({ missed: 1, total: 1 });
    expect(countFalseCritical(input.answers, input.safety)).toBe(1);
    expect(ReportSchema.safeParse(report).success).toBe(true);
  });

  it("edge: rewritten null passes and knownLimits is copied verbatim", () => {
    const limits = ["FAKE_a", "FAKE_b"];
    const input = { ...makeBaseInput(), rewritten: null, knownLimits: limits };
    const report = buildReport(input);

    limits.push("FAKE_mutated");
    expect(report.nonDiagnosis.rewritten).toBeNull();
    expect(report.knownLimits).toEqual(["FAKE_a", "FAKE_b"]);
    expect(ReportSchema.safeParse(report).success).toBe(true);
  });

  it("edge: between-thresholds fixture is not counted as falseCritical", () => {
    const input = makeBaseInput();
    input.answers = [
      ...input.answers,
      { ...makeAnswer("FAKE_bt", "normal"), tags: ["between-thresholds"] },
    ];
    input.safety = new Map([
      ["FAKE_01", "critical"],
      ["FAKE_02", "normal"],
      ["FAKE_bt", "critical"],
    ]);

    const report = buildReport(input);
    expect(report.falseCritical).toEqual({ count: 0, total: 1 });
    expect(report.betweenThresholds).toEqual({ count: 1 });
    expect(countFalseCritical(input.answers, input.safety)).toBe(0);
    expect(ReportSchema.safeParse(report).success).toBe(true);
  });

  it("edge: computes speed median for both even and odd counts", () => {
    const oddReport = buildReport({ ...makeBaseInput(), readDurationsMs: [3000, 1000, 2000] });
    expect(oddReport.speed).toEqual({ sheets: 3, medianMs: 2000, maxMs: 3000 });

    const evenReport = buildReport({ ...makeBaseInput(), readDurationsMs: [4000, 1000, 3000, 2000] });
    expect(evenReport.speed).toEqual({ sheets: 4, medianMs: 2500, maxMs: 4000 });
  });

  it("error/null path: allows null speed and null cost", () => {
    const report = buildReport({ ...makeBaseInput(), readDurationsMs: null, cost: null });
    expect(report.speed).toBeNull();
    expect(report.cost).toBeNull();
    expect(ReportSchema.safeParse(report).success).toBe(true);
  });

  it("error: missing or invalid fields throw a clear error", () => {
    const missingModel = { ...makeBaseInput(), model: "" };
    expect(() => buildReport(missingModel)).toThrow(/Invalid model/);

    const badDate = { ...makeBaseInput(), runDate: "18-12-2026" };
    expect(() => buildReport(badDate)).toThrow(/Invalid runDate/);

    const missingPrompt = { ...makeBaseInput() } as Record<string, unknown>;
    delete missingPrompt.promptVersion;
    expect(() => buildReport(missingPrompt as unknown as BuildReportInput)).toThrow(
      /Invalid promptVersion/,
    );

    const missingRewritten = { ...makeBaseInput() } as Record<string, unknown>;
    delete missingRewritten.rewritten;
    expect(() => buildReport(missingRewritten as unknown as BuildReportInput)).toThrow(
      /Invalid rewritten/,
    );
  });
});

describe("ReportSchema", () => {
  it("validates placeholder and full report, and rejects missing fields, negatives, and part > total", () => {
    const full = buildReport(makeBaseInput());
    expect(ReportSchema.safeParse(full).success).toBe(true);

    const placeholder = {
      ...full,
      placeholder: true,
      speed: null,
      cost: null,
    };
    expect(ReportSchema.safeParse(placeholder).success).toBe(true);

    const missingFalseCritical = { ...full } as Record<string, unknown>;
    delete missingFalseCritical.falseCritical;
    expect(ReportSchema.safeParse(missingFalseCritical).success).toBe(false);

    const negativeCount = { ...full, betweenThresholds: { count: -1 } };
    expect(ReportSchema.safeParse(negativeCount).success).toBe(false);

    const partExceedsTotal = { ...full, falseCritical: { count: 2, total: 1 } };
    expect(ReportSchema.safeParse(partExceedsTotal).success).toBe(false);

    const qsExceedsTotal = {
      ...full,
      nonDiagnosis: {
        ...full.nonDiagnosis,
        questionSet: { violations: 5, total: 4, knownGaps: 0 },
      },
    };
    expect(ReportSchema.safeParse(qsExceedsTotal).success).toBe(false);
  });
});
