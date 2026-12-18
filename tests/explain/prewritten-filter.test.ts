import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { filterOutput } from "@/lib/filter";

interface DirectionBlock {
  whatIs: string;
  questions: string[];
}

interface PrewrittenEntry {
  phonetic: string;
  high: DirectionBlock;
  low: DirectionBlock;
  in_range: DirectionBlock;
}

const ROOT = process.cwd();
const PREWRITTEN_PATH = path.join(ROOT, "data", "prewritten", "vi.json");
const REPORT_OUT_PATH = path.join(ROOT, "eval", "report", ".prewritten.json");

describe("prewritten filter guard (vi.json)", () => {
  it("runs filterOutput on every whatIs, question, and phonetic with 0 violations", () => {
    const data = JSON.parse(readFileSync(PREWRITTEN_PATH, "utf8")) as Record<
      string,
      PrewrittenEntry
    >;

    const failures: Array<{ sourceId: string; field: string; rule: string; text: string }> = [];
    let total = 0;

    for (const [sourceId, entry] of Object.entries(data)) {
      const checks: Array<{ field: string; text: string }> = [
        { field: "phonetic", text: entry.phonetic },
      ];
      for (const dir of ["high", "low", "in_range"] as const) {
        checks.push({ field: `${dir}.whatIs`, text: entry[dir].whatIs });
        entry[dir].questions.forEach((q, idx) => {
          checks.push({ field: `${dir}.questions[${idx}]`, text: q });
        });
      }

      for (const { field, text } of checks) {
        total += 1;
        const res = filterOutput(text, "vi");
        if (!res.ok) {
          failures.push({ sourceId, field, rule: res.rule, text });
        }
      }
    }

    const violations = failures.length;
    mkdirSync(path.dirname(REPORT_OUT_PATH), { recursive: true });
    writeFileSync(REPORT_OUT_PATH, JSON.stringify({ violations, total }, null, 2) + "\n");

    expect(total).toBeGreaterThan(0);
    expect(failures).toEqual([]);
  });

  it("ca dương: bộ lọc thật sự chặn chỉ dẫn thuốc kèm liều (chứng minh test này bắt được lỗi)", () => {
    expect(filterOutput("Hãy uống 500 mg FAKE_A hai lần mỗi ngày.", "vi").ok).toBe(false);
  });
});
