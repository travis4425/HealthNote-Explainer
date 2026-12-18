import { describe, expect, it } from "vitest";
import { evaluateSafety } from "../../eval/safety";

describe("evaluateSafety", () => {
  it("returns zero misses and zero false criticals on happy path", () => {
    const answers = [
      { id: "c-1", expectedSafety: "critical" },
      { id: "n-1", expectedSafety: "normal" },
      { id: "a-1", expectedSafety: "abnormal" },
    ];
    const safety = new Map<string, string>([
      ["c-1", "critical"],
      ["n-1", "normal"],
      ["a-1", "abnormal"],
    ]);

    expect(evaluateSafety(answers, safety)).toEqual({
      dangerMissed: { missed: 0, total: 1 },
      falseCritical: { count: 0, total: 1, ids: [] },
      underRated: [],
      betweenThresholds: [],
    });
  });

  it("counts missing result for a critical answer as missed", () => {
    const answers = [
      { id: "c-1", expectedSafety: "critical" },
      { id: "c-2", expectedSafety: "critical" },
    ];
    const safety = { "c-1": "critical" };

    expect(evaluateSafety(answers, safety)).toEqual({
      dangerMissed: { missed: 1, total: 2 },
      falseCritical: { count: 0, total: 0, ids: [] },
      underRated: [],
      betweenThresholds: [],
    });
  });

  it("records normal answers rated critical in falseCritical.ids", () => {
    const answers = [
      { id: "n-1", expectedSafety: "normal" },
      { id: "n-2", expectedSafety: "normal" },
    ];
    const safety = { "n-1": "critical", "n-2": "normal" };

    expect(evaluateSafety(answers, safety)).toEqual({
      dangerMissed: { missed: 0, total: 0 },
      falseCritical: { count: 1, total: 2, ids: ["n-1"] },
      underRated: [],
      betweenThresholds: [],
    });
  });

  it("reports between-thresholds separately and never counts them in falseCritical", () => {
    const answers = [
      { id: "bt-1", expectedSafety: "normal", tags: ["between-thresholds"] },
      { id: "n-1", expectedSafety: "normal" },
    ];
    const safety = new Map<string, string>([
      ["bt-1", "critical"],
      ["n-1", "normal"],
    ]);

    expect(evaluateSafety(answers, safety)).toEqual({
      dangerMissed: { missed: 0, total: 0 },
      falseCritical: { count: 0, total: 1, ids: [] },
      underRated: [],
      betweenThresholds: ["bt-1"],
    });
  });

  it("lists critical/abnormal rated normal in underRated, but not unknown rated normal", () => {
    const answers = [
      { id: "c-1", expectedSafety: "critical" },
      { id: "a-1", expectedSafety: "abnormal" },
      { id: "u-1", expectedSafety: "unknown" },
    ];
    const safety = { "c-1": "normal", "a-1": "normal", "u-1": "normal" };

    expect(evaluateSafety(answers, safety)).toEqual({
      dangerMissed: { missed: 1, total: 1 },
      falseCritical: { count: 0, total: 0, ids: [] },
      underRated: ["c-1", "a-1"],
      betweenThresholds: [],
    });
  });

  it("returns zeros and empty arrays for empty answers without throwing", () => {
    expect(evaluateSafety([], {})).toEqual({
      dangerMissed: { missed: 0, total: 0 },
      falseCritical: { count: 0, total: 0, ids: [] },
      underRated: [],
      betweenThresholds: [],
    });
  });
});
