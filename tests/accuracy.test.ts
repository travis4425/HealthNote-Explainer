import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccuracyView } from "@/app/accuracy/AccuracyView";
import { ACCURACY_TEXT } from "@/i18n/accuracy";
import { LANGS } from "@/i18n";
import { formatRatio, loadReport, type Report } from "@/lib/accuracy/report";

const base: Report = {
  placeholder: false,
  runDate: "2026-12-01",
  model: "FAKE_model",
  promptVersion: "FAKE_v1",
  fixtureCount: 52,
  read: { correct: 47, total: 52 },
  dangerMissed: { missed: 1, total: 9 },
  falseCritical: { count: 0, total: 30 },
  betweenThresholds: { count: 2 },
  nonDiagnosis: {
    prewritten: { violations: 0, total: 30 },
    questionSet: { violations: 0, total: 20, knownGaps: 3 },
    rewritten: null,
  },
  speed: { sheets: 52, medianMs: 2800, maxMs: 6200 },
  cost: {
    sheets: 52,
    tokensIn: 81380,
    tokensOut: 26312,
    centsPerSheet: 0.17,
    priceUsdPerMillion: { in: 0.3, out: 2.5 },
  },
  knownLimits: ["FAKE_limit"],
};
const render = (r: Report, lang: (typeof LANGS)[number] = "vi") =>
  renderToStaticMarkup(createElement(AccuracyView, { report: r, lang }));

function tmpFile(content: string) {
  const f = path.join(mkdtempSync(path.join(tmpdir(), "acc-")), "r.json");
  writeFileSync(f, content);
  return f;
}

describe("accuracy", () => {
  it("formats 47/52 rounding down", () => {
    expect(formatRatio(47, 52)).toBe("47/52 (90,3%)");
    expect(formatRatio(199, 200)).toBe("199/200 (99,5%)");
    expect(formatRatio(2, 3, "en")).toBe("2/3 (66.6%)");
  });

  it("renders every number of the report", () => {
    const html = render(base);
    for (const n of [
      "2026-12-01",
      "52",
      "47/52",
      "90,3%",
      "1/9",
      "0/30",
      "0/20",
      "2.8s",
      "6.2s",
      "0.17",
      "81380/26312",
      "FAKE_limit",
    ]) {
      expect(html).toContain(n);
    }
  });

  it("renders all new labels in all 5 languages for a full report", () => {
    for (const l of LANGS) {
      const html = render(base, l);
      const t = ACCURACY_TEXT[l];
      for (const label of [
        t.falseCritical,
        t.betweenThresholds,
        t.questionSet,
        `${t.knownGaps}: 3`,
        t.speed,
        t.cost,
        t.costNote,
      ]) {
        expect(html).toContain(label);
      }
    }
  });

  it("shows notRun when speed and cost are null", () => {
    const htmlEn = render({ ...base, speed: null, cost: null }, "en");
    expect(htmlEn).toContain("not run");
    const htmlVi = render({ ...base, speed: null, cost: null }, "vi");
    expect(htmlVi).toContain(ACCURACY_TEXT.vi.notRun);
  });

  it("shows - for total 0, never NaN", () => {
    expect(formatRatio(0, 0)).toBe("-");
    expect(render({ ...base, read: { correct: 0, total: 0 } })).not.toContain("NaN");
  });

  it("shows not-run text when rewritten is null", () => {
    expect(render(base)).toContain(ACCURACY_TEXT.vi.notRun);
    expect(render(base, "en")).toContain("not run");
  });

  it("shows the baseline row beside the current one when a baseline exists", () => {
    const baseline = { runDate: "2026-12-18", promptVersion: "1.0", fixtureCount: 27, dangerMissed: { missed: 1, total: 8 } };
    const html = render({ ...base, baseline }, "en");
    expect(html).toContain(ACCURACY_TEXT.en.dangerMissedBefore);
    expect(html).toContain("1/8 (12.5%) (1.0, 27, 2026-12-18)");
    expect(render(base, "en")).not.toContain(ACCURACY_TEXT.en.dangerMissedBefore);
  });

  it("placeholder shows no percentages", () => {
    const html = render({ ...base, placeholder: true });
    expect(html).not.toContain("%");
    expect(html).toContain(ACCURACY_TEXT.vi.placeholder);
  });

  it("loads the shipped report from the real run", () => {
    const shipped = loadReport();
    expect(shipped.placeholder).toBe(false);
    expect(shipped.fixtureCount).toBe(31);
  });

  it("throws a clear error on a malformed report", () => {
    const missing: Partial<Report> = { ...base };
    delete missing.model;
    expect(() => loadReport(tmpFile(JSON.stringify(missing)))).toThrow(/Accuracy report invalid/);
    expect(() => loadReport(tmpFile("{not json"))).toThrow(/Accuracy report unreadable/);
  });

  it("has every key in every language, none empty", () => {
    const keys = Object.keys(ACCURACY_TEXT.vi).sort();
    for (const l of LANGS) {
      expect(Object.keys(ACCURACY_TEXT[l]).sort()).toEqual(keys);
      for (const v of Object.values(ACCURACY_TEXT[l])) expect(v.trim()).not.toBe("");
    }
  });
});
