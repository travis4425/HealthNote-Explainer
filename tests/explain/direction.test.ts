import { describe, expect, it } from "vitest";
import { computeDirection } from "@/lib/explain/direction";

describe("computeDirection", () => {
  it.each([
    [
      "upper bound exceeded (comma decimal)",
      { value: "5,8", unit: "mmol/L", refRange: "< 5,2", flag: null },
      "high",
    ],
    [
      "lower bound satisfied (in_range)",
      { value: "1,3", unit: "mmol/L", refRange: "> 1,0", flag: null },
      "in_range",
    ],
    [
      "flag L with no refRange",
      { value: "3,0", unit: "mmol/L", refRange: null, flag: "L" },
      "low",
    ],
    [
      "refRange and flag disagree -> printed range wins",
      { value: "4,0", unit: "mmol/L", refRange: "3,5 - 5,0", flag: "H" },
      "in_range",
    ],
    [
      "interval upper exceeded (comma decimal)",
      { value: "5,1", unit: "mmol/L", refRange: "3,5 - 5,0", flag: null },
      "high",
    ],
    [
      "interval lower exceeded (dot decimal)",
      { value: "3.4", unit: "mmol/L", refRange: "3.5 - 5.0", flag: null },
      "low",
    ],
    [
      "strict upper bound touched -> high",
      { value: "5,2", unit: "mmol/L", refRange: "< 5,2", flag: null },
      "high",
    ],
    [
      "inclusive upper bound touched -> in_range",
      { value: "5,2", unit: "mmol/L", refRange: "≤ 5,2", flag: null },
      "in_range",
    ],
    [
      "strict lower bound touched -> low",
      { value: "1,0", unit: "mmol/L", refRange: "> 1,0", flag: null },
      "low",
    ],
    [
      "bounded value inside upper refRange",
      { value: "< 0,5", unit: "mg/L", refRange: "< 5,2", flag: null },
      "in_range",
    ],
    [
      "no refRange and no flag -> null",
      { value: "5,8", unit: "mmol/L", refRange: null, flag: null },
      null,
    ],
    [
      "qualitative value without flag -> null",
      { value: "dương tính", unit: null, refRange: "3,5 - 5,0", flag: null },
      null,
    ],
    [
      "qualitative value with flag -> uses flag",
      { value: "dương tính", unit: null, refRange: null, flag: "cao" },
      "high",
    ],
  ])("%s", (_label, item, expected) => {
    expect(computeDirection(item)).toBe(expected);
  });

  it.each([
    ["H", "high"],
    ["HH", "high"],
    ["High", "high"],
    ["↑", "high"],
    ["cao", "high"],
    ["L", "low"],
    ["LL", "low"],
    ["Low", "low"],
    ["↓", "low"],
    ["thấp", "low"],
  ] as const)(
    "recognizes flag %j as %s when refRange is absent",
    (flag, expected) => {
      expect(
        computeDirection({ value: "?", unit: null, refRange: null, flag }),
      ).toBe(expected);
    },
  );

  it("never converts units (INV-7): ignores refRange in a different unit", () => {
    expect(
      computeDirection({
        value: "100",
        unit: "mg/dL",
        refRange: "3,5 - 5,5 mmol/L",
        flag: null,
      }),
    ).toBeNull();
    expect(
      computeDirection({
        value: "100",
        unit: "mg/dL",
        refRange: "3,5 - 5,5 mmol/L",
        flag: "L",
      }),
    ).toBe("low");
  });

  it("accepts matching normalized units in refRange", () => {
    expect(
      computeDirection({
        value: "6,0",
        unit: "×10^9/L",
        refRange: "4,0 - 10,0 10^9/L",
        flag: null,
      }),
    ).toBe("in_range");
  });
});

describe("computeDirection ambiguity at a strict limit (review)", () => {
  it("returns null for '<= 5,2' against '< 5,2' and '>= 1,0' against '> 1,0'", () => {
    expect(
      computeDirection({
        value: "<= 5,2",
        unit: "mmol/L",
        refRange: "< 5,2",
        flag: null,
      }),
    ).toBeNull();
    expect(
      computeDirection({
        value: ">= 1,0",
        unit: "mmol/L",
        refRange: "> 1,0",
        flag: null,
      }),
    ).toBeNull();
  });
  it("still decides when the limit is not strict", () => {
    expect(
      computeDirection({
        value: "<= 5,2",
        unit: "mmol/L",
        refRange: "<= 5,2",
        flag: null,
      }),
    ).toBe("in_range");
  });
});
