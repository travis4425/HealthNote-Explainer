import { describe, expect, it } from "vitest";
import { parseCriticalRange, parseRange, parseValue } from "@/lib/safety/parse";

describe("parseValue", () => {
  it.each([
    ["decimal comma", "5,8", 5.8],
    ["decimal point", "5.8", 5.8],
    ["space grouping", "1 200", 1200],
    ["non-breaking space grouping (U+00A0)", "1\u00A0200", 1200],
    ["narrow non-breaking space grouping (U+202F)", "1\u202F200", 1200],
    ["comma grouping with a decimal point", "1,200.0", 1200],
    ["point grouping with a decimal comma", "1.200,0", 1200],
    ["space grouping with a decimal comma", "1 200,5", 1200.5],
  ])("reads %s (%j) as %s", (_label, raw, value) => {
    expect(parseValue(raw)).toEqual({ kind: "numbers", values: [value] });
  });

  it.each([
    ["ambiguous point", "1.200"],
    ["ambiguous comma", "1,200"],
  ])("reads %s (%j) as both a decimal and a grouped integer", (_label, raw) => {
    const parsed = parseValue(raw);

    expect(parsed).toEqual({ kind: "numbers", values: expect.arrayContaining([1.2, 1200]) });
    expect(parsed).toHaveProperty("values.length", 2);
  });

  it.each([
    ["< 20", "<", 20],
    ["> 400", ">", 400],
    ["≤ 5,8", "<=", 5.8],
    ["≥ 6,5", ">=", 6.5],
    ["<= 5.8", "<=", 5.8],
    [">= 6.5", ">=", 6.5],
  ])("reads %j as a %s bound at %s", (raw, op, value) => {
    expect(parseValue(raw)).toEqual({ kind: "bound", op, values: [value] });
  });

  it.each([
    ["positive text", "dương tính"],
    ["plus sign", "+"],
    ["empty input", ""],
    ["repeated commas", "5,8,9"],
    ["repeated points", "1..2"],
    ["trailing letter", "12a"],
    ["separated minus sign", "- 5"],
  ])("treats %s (%j) as qualitative", (_label, raw) => {
    expect(parseValue(raw)).toEqual({ kind: "qualitative" });
  });
});

describe("parseRange", () => {
  it.each([
    ["hyphen interval", "3,5 - 5,1", { low: 3.5, high: 5.1 }],
    ["en dash interval with a unit", "3,5–5,1 mmol/L", { low: 3.5, high: 5.1, unit: "mmol/L" }],
    ["tilde interval", "3,5 ~ 5,1", { low: 3.5, high: 5.1 }],
    ["strict upper bound", "< 5,2", { high: 5.2 }],
    ["inclusive upper bound", "≤ 5,2", { high: 5.2 }],
    ["strict lower bound", "> 6,5", { low: 6.5 }],
    ["inclusive lower bound with a unit", "≥ 6,5 mmol/L", { low: 6.5, unit: "mmol/L" }],
    ["ambiguous endpoints", "1.200 - 2.000", null],
    ["unsupported syntax", "FAKE_RANGE", null],
    ["missing input", null, null],
  ])("reads %s (%j)", (_label, raw, expected) => {
    expect(parseRange(raw)).toEqual(expected);
  });
});

describe("parseCriticalRange", () => {
  it.each([
    ["Vietnamese two-sided with one unit", "≤ 2,5 / ≥ 6,5 mmol/L", { low: 2.5, high: 6.5, unit: "mmol/L" }],
    ["unit on both sides", "≤ 2,5 mmol/L / ≥ 6,5 mmol/L", { low: 2.5, high: 6.5, unit: "mmol/L" }],
    ["no spaces around the slash", "≤2.5/≥6.5", { low: 2.5, high: 6.5 }],
    ["English or", "<2.5 or >6.5", { low: 2.5, high: 6.5 }],
    ["Vietnamese hoặc", "< 2,5 hoặc > 6,5 mmol/L", { low: 2.5, high: 6.5, unit: "mmol/L" }],
    ["reversed order", ">= 6.5 ; <= 2.5", { low: 2.5, high: 6.5 }],
    ["label before the limits", "Critical: <2.5 or >6.5 mEq/L", { low: 2.5, high: 6.5, unit: "mEq/L" }],
    ["Japanese 以下 / 以上", "2.5以下 / 6.5以上", { low: 2.5, high: 6.5 }],
    ["Japanese with または and a unit", "2.5未満 または 6.5超 mmol/L", { low: 2.5, high: 6.5, unit: "mmol/L" }],
    ["uppercase OR", "<2.5 OR >6.5", { low: 2.5, high: 6.5 }],
    ["uppercase HOẶC", "< 2,5 HOẶC > 6,5", { low: 2.5, high: 6.5 }],
    ["Japanese label", "危険値: 2.5以下 / 6.5以上", { low: 2.5, high: 6.5 }],
    ["unit as a label is not stripped", "mg/dL: <2.5 or >6.5", null],
    ["population label is not stripped", "Children: <2.5 or >6.5", null],
    ["label before a one-sided limit", "Critical: ≥ 6,5 mmol/L", { low: 6.5, unit: "mmol/L" }],
    ["one-sided stays as parseRange", "≥ 6,5 mmol/L", { low: 6.5, unit: "mmol/L" }],
    ["interval stays as parseRange", "2,5 - 6,5", { low: 2.5, high: 6.5 }],
    ["both sides high", "> 5 / > 6", null],
    ["both sides low", "< 5 / < 6", null],
    ["inverted limits", "≤ 6,5 / ≥ 2,5", null],
    ["different units", "≤ 2,5 mmol/L / ≥ 6,5 mg/dL", null],
    ["three parts", "< 1 / < 2 / > 3", null],
    ["ambiguous thousands", "< 1.200 / > 2.000", null],
    ["free text", "see lab director / call", null],
    ["missing input", null, null],
  ])("reads %s (%j)", (_label, raw, expected) => {
    expect(parseCriticalRange(raw)).toEqual(expected);
  });
});
