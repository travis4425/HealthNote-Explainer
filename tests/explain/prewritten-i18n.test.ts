import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { filterOutput } from "@/lib/filter";

const directionBlockSchema = z.object({
  whatIs: z.string().trim().min(1),
  questions: z.array(z.string().trim().min(1)).min(2).max(3),
});

const entrySchema = z.object({
  phonetic: z.string().trim().min(1),
  high: directionBlockSchema,
  low: directionBlockSchema,
  in_range: directionBlockSchema,
});

const prewrittenFileSchema = z.record(z.string(), entrySchema);

const sourceSchema = z.array(
  z.object({
    sourceId: z.string().min(1),
  }),
);

function findDuplicateJsonKeys(raw: string): string[] {
  const duplicates: string[] = [];
  let i = 0;

  function skipWs(): void {
    while (i < raw.length && /\s/.test(raw[i])) {
      i += 1;
    }
  }

  function readString(): string {
    i += 1;
    let out = "";
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === "\\") {
        const next = raw[i + 1];
        if (next === "u") {
          out += String.fromCharCode(parseInt(raw.slice(i + 2, i + 6), 16));
          i += 6;
        } else {
          out += next ?? "";
          i += 2;
        }
        continue;
      }
      if (ch === '"') {
        i += 1;
        return out;
      }
      out += ch;
      i += 1;
    }
    throw new Error("Unterminated JSON string");
  }

  function scanValue(): void {
    skipWs();
    const ch = raw[i];
    if (ch === "{") {
      i += 1;
      skipWs();
      const seen = new Set<string>();
      if (raw[i] === "}") {
        i += 1;
        return;
      }
      while (i < raw.length) {
        skipWs();
        const key = readString();
        if (seen.has(key)) {
          duplicates.push(key);
        }
        seen.add(key);
        skipWs();
        i += 1;
        scanValue();
        skipWs();
        if (raw[i] === ",") {
          i += 1;
          continue;
        }
        if (raw[i] === "}") {
          i += 1;
          return;
        }
        throw new Error(`Unexpected token in object at ${i}`);
      }
    } else if (ch === "[") {
      i += 1;
      skipWs();
      if (raw[i] === "]") {
        i += 1;
        return;
      }
      while (i < raw.length) {
        scanValue();
        skipWs();
        if (raw[i] === ",") {
          i += 1;
          continue;
        }
        if (raw[i] === "]") {
          i += 1;
          return;
        }
        throw new Error(`Unexpected token in array at ${i}`);
      }
    } else if (ch === '"') {
      readString();
    } else {
      while (i < raw.length && !/[\s,\]}]/.test(raw[i])) {
        i += 1;
      }
    }
  }

  scanValue();
  return duplicates;
}

const LANG_CONFIGS = [
  {
    lang: "en",
    reassurancePattern: /completely normal|you are healthy|nothing to worry/iu,
    dosingFixture: "Take 500 mg twice a day.",
  },
  {
    lang: "zh",
    reassurancePattern: /完全正常|很健康|不用担心/u,
    dosingFixture: "每天服用500毫克。",
  },
  {
    lang: "es",
    reassurancePattern: /completamente normal|está sano|no hay de qué preocuparse/iu,
    dosingFixture: "Tome 500 mg al día.",
  },
  {
    lang: "ja",
    reassurancePattern: /完全に正常|健康です|心配ありません/u,
    dosingFixture: "1日500mg服用してください。",
  },
] as const;

const ROOT = process.cwd();
const sources = sourceSchema.parse(
  JSON.parse(readFileSync(join(ROOT, "data", "sources.json"), "utf8")),
);
const expectedIds = sources.map((s) => s.sourceId).sort();
const doseUnitPattern = /\d\s*(?:mg|mcg|g|ml|iu)\b/iu;

describe.each(LANG_CONFIGS)("data/prewritten/$lang.json", ({
  lang,
  reassurancePattern,
  dosingFixture,
}) => {
  const filePath = join(ROOT, "data", "prewritten", `${lang}.json`);
  const rawBuffer = readFileSync(filePath);
  const rawText = rawBuffer.toString("utf8");
  const parsed = prewrittenFileSchema.parse(JSON.parse(rawText));

  it("is valid UTF-8 NFC with no duplicate JSON keys", () => {
    expect(Buffer.from(rawText, "utf8").equals(rawBuffer)).toBe(true);
    expect(rawText).toBe(rawText.normalize("NFC"));
    expect(findDuplicateJsonKeys(rawText)).toEqual([]);
  });

  it("contains exactly the 16 sourceIds from data/sources.json with valid shape", () => {
    const actualIds = Object.keys(parsed).sort();
    expect(actualIds).toEqual(expectedIds);
    expect(actualIds).toHaveLength(16);
  });

  it("passes filterOutput(text, lang) for every phonetic, whatIs, and question", () => {
    const failures: Array<{ sourceId: string; field: string; rule: string; text: string }> = [];

    for (const [sourceId, entry] of Object.entries(parsed)) {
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
        const res = filterOutput(text, lang);
        if (!res.ok) {
          failures.push({ sourceId, field, rule: res.rule, text });
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it("does not reassure absolutely in in_range.whatIs", () => {
    for (const [sourceId, entry] of Object.entries(parsed)) {
      expect(entry.in_range.whatIs, `${sourceId}: in_range.whatIs`).not.toMatch(
        reassurancePattern,
      );
    }
  });

  it("contains no digits followed by mg/mcg/g/ml/IU", () => {
    for (const [sourceId, entry] of Object.entries(parsed)) {
      const texts = [
        entry.phonetic,
        ...(["high", "low", "in_range"] as const).flatMap((dir) => [
          entry[dir].whatIs,
          ...entry[dir].questions,
        ]),
      ];

      for (const text of texts) {
        expect(text, `${sourceId}: "${text}"`).not.toMatch(doseUnitPattern);
      }
    }
  });

  it("rejects a deliberately dosing sentence via filterOutput", () => {
    expect(filterOutput(dosingFixture, lang).ok).toBe(false);
  });
});
