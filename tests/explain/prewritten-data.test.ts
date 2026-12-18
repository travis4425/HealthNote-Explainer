import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";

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
    i += 1; // skip opening quote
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
        i += 1; // skip ':'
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

const root = process.cwd();
const prewrittenPath = join(root, "data", "prewritten", "vi.json");
const sourcesPath = join(root, "data", "sources.json");

describe("data/prewritten/vi.json", () => {
  const rawBuffer = readFileSync(prewrittenPath);
  const rawText = rawBuffer.toString("utf8");
  const parsedJson: unknown = JSON.parse(rawText);
  const parsed = prewrittenFileSchema.parse(parsedJson);
  const sources = sourceSchema.parse(JSON.parse(readFileSync(sourcesPath, "utf8")));

  it("is valid UTF-8 NFC with no duplicate JSON keys", () => {
    expect(Buffer.from(rawText, "utf8").equals(rawBuffer)).toBe(true);
    expect(rawText).toBe(rawText.normalize("NFC"));
    expect(findDuplicateJsonKeys(rawText)).toEqual([]);
    expect(findDuplicateJsonKeys('{"a": 1, "a": 2}')).toEqual(["a"]);
  });

  it("contains exactly the sourceIds from data/sources.json with valid shape", () => {
    const expectedIds = sources.map((s) => s.sourceId).sort();
    const actualIds = Object.keys(parsed).sort();
    expect(actualIds).toEqual(expectedIds);
    expect(actualIds).toHaveLength(16);
  });

  it("contains no dosage/unit numbers or forbidden medical-advice phrases", () => {
    const doseUnitPattern = /\d\s*(?:mg|mcg|g|ml|iu|viên)\b/iu;
    const forbiddenTerms = ["bạn bị", "chẩn đoán là", "uống", "thuốc", "liều"];

    for (const [sourceId, entry] of Object.entries(parsed)) {
      const texts = [
        entry.phonetic,
        ...(["high", "low", "in_range"] as const).flatMap((dir) => [
          entry[dir].whatIs,
          ...entry[dir].questions,
        ]),
      ];

      for (const text of texts) {
        expect(text, `${sourceId}: dose/unit pattern in "${text}"`).not.toMatch(doseUnitPattern);
        const lower = text.toLowerCase();
        for (const term of forbiddenTerms) {
          expect(lower, `${sourceId}: forbidden term "${term}" in "${text}"`).not.toContain(term);
        }
      }
    }
  });

  it("does not reassure absolutely in in_range whatIs", () => {
    const absoluteReassurances = ["bình thường hoàn toàn", "không sao", "khỏe mạnh"];

    for (const [sourceId, entry] of Object.entries(parsed)) {
      const lower = entry.in_range.whatIs.toLowerCase();
      for (const phrase of absoluteReassurances) {
        expect(lower, `${sourceId}: "${phrase}" in in_range.whatIs`).not.toContain(phrase);
      }
    }
  });
});
