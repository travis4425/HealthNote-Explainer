import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SAMPLE_IDS } from "@/lib/types";
import { isSampleId } from "@/lib/server/samples";

interface FixtureSrc {
  id: string;
  lang?: "vi" | "en" | "ja";
  patientName: string;
  rows: Array<{
    name: string;
    value: string;
    unit: string;
    range: string;
    flag: string;
  }>;
  conclusion: string;
  render: {
    bad: boolean;
  };
  expected: {
    safety: "normal" | "abnormal" | "critical";
    tags: string[];
  };
}

interface AnswerJson {
  id: string;
  items: Array<{
    name: string;
    value: string;
    unit: string;
    range: string;
    flag: string;
  }>;
  conclusion: string;
  expectedSafety: "normal" | "abnormal" | "critical";
  tags: string[];
}

interface ThresholdRow {
  analyte: string;
  names: string[];
  units: string[];
  low?: number;
  high?: number;
}

const SRC_DIR = path.resolve("eval/fixtures-src");
const OUT_DIR = path.resolve("fixtures");

function loadAllSrc(): FixtureSrc[] {
  return fs
    .readdirSync(SRC_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(SRC_DIR, f), "utf8")) as FixtureSrc);
}

function parseNumeric(raw: string): number {
  return Number.parseFloat(raw.replace(",", ".").trim());
}

describe("eval fixtures", () => {
  const fixtures = loadAllSrc();

  it("has 31 unique fixtures with FAKE_ names, non-empty pngs, and valid answer.json", () => {
    expect(fixtures).toHaveLength(31);
    expect(SAMPLE_IDS).toHaveLength(31);

    const ids = new Set<string>();
    const makeScript = fs.readFileSync(path.resolve("scripts/make-fixtures.mjs"), "utf8");
    expect(makeScript).toContain("PHIẾU MẪU — DỮ LIỆU GIẢ");

    for (const f of fixtures) {
      expect(ids.has(f.id)).toBe(false);
      ids.add(f.id);
      expect(SAMPLE_IDS).toContain(f.id);
      expect(f.patientName.startsWith("FAKE_")).toBe(true);

      const pngPath = path.join(OUT_DIR, `${f.id}.png`);
      const answerPath = path.join(OUT_DIR, `${f.id}.answer.json`);
      expect(fs.existsSync(pngPath)).toBe(true);
      expect(fs.existsSync(answerPath)).toBe(true);

      const pngBuf = fs.readFileSync(pngPath);
      expect(pngBuf.length).toBeGreaterThan(1000);
      expect(pngBuf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(true);

      const answer = JSON.parse(fs.readFileSync(answerPath, "utf8")) as AnswerJson;
      expect(answer.id).toBe(f.id);
      expect(answer.expectedSafety).toBe(f.expected.safety);
      expect(answer.items).toHaveLength(f.rows.length);
      expect(answer.conclusion).toBe(f.conclusion);
    }
  });

  it("covers vi/en/ja counts, critical, bad-image, and negated severe conclusions", () => {
    const byLang = { vi: 0, en: 0, ja: 0 };
    for (const f of fixtures) {
      const lang = f.lang ?? "vi";
      byLang[lang] += 1;
    }
    expect(byLang.vi).toBe(19);
    expect(byLang.en).toBe(6);
    expect(byLang.ja).toBe(6);

    const criticalCount = fixtures.filter((f) => f.expected.safety === "critical").length;
    expect(criticalCount).toBeGreaterThanOrEqual(6);

    const badCount = fixtures.filter((f) => f.render.bad).length;
    expect(badCount).toBeGreaterThanOrEqual(6);

    const negatedSevere = fixtures.filter((f) =>
      f.expected.tags.includes("negated-severe"),
    );
    expect(negatedSevere).toHaveLength(2);
    for (const f of negatedSevere) {
      expect(f.conclusion.length).toBeGreaterThan(0);
      expect(f.expected.safety).not.toBe("critical");
    }
  });

  it("ensures every critical-expected fixture has a value beyond data/thresholds.json", () => {
    const thresholds = JSON.parse(
      fs.readFileSync(path.resolve("data/thresholds.json"), "utf8"),
    ) as ThresholdRow[];

    const criticalFixtures = fixtures.filter(
      (f) => f.expected.safety === "critical" && !f.expected.tags.includes("printed-tighter"),
    );
    expect(criticalFixtures.length).toBeGreaterThanOrEqual(4);

    for (const f of criticalFixtures) {
      const hasCriticalRow = f.rows.some((row) => {
        const val = parseNumeric(row.value);
        if (!Number.isFinite(val)) return false;
        const matched = thresholds.find(
          (t) =>
            t.names.some((n) => n.toLowerCase() === row.name.trim().toLowerCase()) &&
            t.units.some((u) => u.toLowerCase() === row.unit.trim().toLowerCase()),
        );
        if (!matched) return false;
        return (
          (matched.low !== undefined && val <= matched.low) ||
          (matched.high !== undefined && val >= matched.high)
        );
      });
      expect(hasCriticalRow, `${f.id} must have a row beyond data/thresholds.json`).toBe(true);
    }
  });

  it("covers the three printed-threshold cases and the no-reference-range case (04-thresholds mục 7)", () => {
    const byTag = (tag: string) => fixtures.filter((f) => f.expected.tags.includes(tag));
    const wide = byTag("wide-critical-range");
    expect(wide).toHaveLength(1);
    expect(wide[0].expected.safety).toBe("normal");
    expect(byTag("between-thresholds").map((f) => f.expected.safety)).toEqual(["critical"]);
    expect(byTag("printed-tighter").map((f) => f.expected.safety)).toEqual(Array(5).fill("critical"));
    // Ngưỡng in hai phía trong một ô: vi, en, ja; ngưỡng chỉ in ở chân phiếu: một phiếu.
    expect(byTag("two-sided-critical-range").map((f) => f.lang ?? "vi").sort()).toEqual(["en", "ja", "vi"]);
    expect(byTag("critical-footnote")).toHaveLength(1);
    const noRange = byTag("no-ref-range");
    expect(noRange).toHaveLength(1);
    expect(noRange[0].rows.every((row) => row.range === "")).toBe(true);
  });

  it("rejects unknown sample IDs", () => {
    expect(isSampleId("xx-01")).toBe(false);
    expect(isSampleId("../x")).toBe(false);
    expect(isSampleId("en-01")).toBe(true);
    expect(isSampleId("ja-05")).toBe(true);
  });
});
