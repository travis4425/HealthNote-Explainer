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
  nonDiagnosis: { prewritten: { violations: 0, total: 30 }, rewritten: null },
  knownLimits: ["FAKE_limit"],
};
const render = (r: Report, lang: "vi" | "en" = "vi") =>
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
    for (const n of ["2026-12-01", "52", "47/52", "90,3%", "1/9", "0/30", "FAKE_limit"]) {
      expect(html).toContain(n);
    }
  });

  it("shows - for total 0, never NaN", () => {
    expect(formatRatio(0, 0)).toBe("-");
    expect(render({ ...base, read: { correct: 0, total: 0 } })).not.toContain("NaN");
  });

  it("shows not-run text when rewritten is null", () => {
    expect(render(base)).toContain(ACCURACY_TEXT.vi.notRun);
    expect(render(base, "en")).toContain("not run");
  });

  it("placeholder shows no percentages", () => {
    const html = render({ ...base, placeholder: true });
    expect(html).not.toContain("%");
    expect(html).toContain(ACCURACY_TEXT.vi.placeholder);
  });

  it("loads the shipped placeholder report", () => {
    expect(loadReport().placeholder).toBe(true);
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
