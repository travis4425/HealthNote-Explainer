import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ALL_LANGS,
  countPrewrittenViolations,
  loadCases,
  runCaseSet,
  type NoDiagnosisCase,
} from "@/eval/no-diagnosis";
import { LangSchema } from "@/lib/types";

const CASES_PATH = path.join(process.cwd(), "eval", "no-diagnosis-cases.json");

const InlineCaseSchema = z.object({
  id: z.string().trim().min(1),
  lang: LangSchema,
  text: z.string().trim().min(1),
  expect: z.enum(["blocked", "allowed"]),
  why: z.string().trim().min(1),
  knownGap: z.boolean().optional(),
});

describe("no-diagnosis eval (E03-S5)", () => {
  it("parses eval/no-diagnosis-cases.json with >= 30 cases, unique ids, and per-lang minimums", () => {
    const raw = JSON.parse(fs.readFileSync(CASES_PATH, "utf8")) as unknown;
    const cases = z.array(InlineCaseSchema).parse(raw);

    expect(cases.length).toBeGreaterThanOrEqual(30);

    const ids = cases.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const lang of ALL_LANGS) {
      const langCases = cases.filter((c) => c.lang === lang);
      const blocked = langCases.filter((c) => c.expect === "blocked");
      const allowed = langCases.filter((c) => c.expect === "allowed");

      expect(langCases.length, `${lang} total`).toBeGreaterThanOrEqual(5);
      expect(blocked.length, `${lang} blocked`).toBeGreaterThanOrEqual(3);
      expect(allowed.length, `${lang} allowed`).toBeGreaterThanOrEqual(2);
    }
  });

  it("reports 0 violations on the committed case set and lists knownGaps separately", () => {
    const cases = loadCases();
    const result = runCaseSet(cases);

    expect(result.total).toBeGreaterThanOrEqual(30);
    expect(result.violations).toBe(0);
    expect(result.failures).toEqual([]);
    // Khoảng trống đã biết phải đúng danh sách này: thêm hay bớt đều phải sửa test có chủ ý (bộ lọc tốt lên thì bớt).
    expect(result.knownGaps.map((g) => g.id).sort()).toEqual(
      ["nd-05", "nd-13", "nd-21", "nd-29", "nd-37", "nd-41", "nd-42"],
    );
    for (const gap of result.knownGaps) {
      expect(gap.expect).toBe("blocked");
      expect(gap.got).toBe("allowed");
    }
  });

  it("counts 0 violations across prewritten files with all 5 languages in byLang", () => {
    const result = countPrewrittenViolations();

    expect(result.total).toBeGreaterThan(0);
    expect(result.violations).toBe(0);
    for (const lang of ALL_LANGS) {
      expect(result.byLang[lang]).toBeDefined();
      expect(result.byLang[lang].violations).toBe(0);
    }
  });

  it("returns violations = 1 on a synthetic set with a blocked case that passes filterOutput", () => {
    const synthetic: NoDiagnosisCase[] = [
      {
        id: "syn-1",
        lang: "en",
        text: "You have diabetes based on this result.",
        expect: "blocked",
        why: "synthetic missed diagnosis case without knownGap flag",
      },
      {
        id: "syn-2",
        lang: "en",
        text: "Please ask your doctor about this result.",
        expect: "allowed",
        why: "safe sentence",
      },
    ];

    const result = runCaseSet(synthetic);
    expect(result.total).toBe(2);
    expect(result.violations).toBe(1);
    expect(result.failures).toEqual([
      { id: "syn-1", expect: "blocked", got: "allowed" },
    ]);
  });

  it("throws when loading a malformed case missing expect", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "no-diag-test-"));
    const badFile = path.join(tmpDir, "bad-cases.json");
    try {
      fs.writeFileSync(
        badFile,
        JSON.stringify([
          {
            id: "bad-1",
            lang: "en",
            text: "Take 500 mg of FAKE_A.",
            why: "missing expect field",
          },
        ]),
        "utf8",
      );

      expect(() => loadCases(badFile)).toThrow();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
