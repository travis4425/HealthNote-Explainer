import { describe, expect, it } from "vitest";
import { classifyItem, type SafetyItem } from "@/lib/safety/items";
import { loadThresholds } from "@/lib/safety/table";

const potassium: SafetyItem = {
  id: "FAKE_ITEM",
  name: "Kali",
  value: "6,8",
  unit: "mmol/L",
  refRange: null,
  flag: null,
  criticalRange: null,
  specimen: "blood",
};

const platelets: SafetyItem = { ...potassium, name: "Tiểu cầu", unit: "×10⁹/L" };
const cholesterol: SafetyItem = { ...potassium, name: "Cholesterol", value: "5,8" };
const tableCritical = { id: potassium.id, level: "critical", basis: "table" };
const printedCritical = { id: potassium.id, level: "critical", basis: "printed" };
const normal = { id: potassium.id, level: "normal" };
const abnormal = { id: potassium.id, level: "abnormal" };
const unknown = { id: potassium.id, level: "unknown" };

describe("classifyItem with critical thresholds", () => {
  it.each([
    ["potassium 6,8 meets the table threshold", potassium, tableCritical],
    ["platelets < 20 are entirely in the low critical range", { ...platelets, value: "< 20" }, tableCritical],
    ["glucose > 400 mg/dL is entirely in the high critical range", { ...potassium, name: "Glucose", value: "> 400", unit: "mg/dL" }, tableCritical],
    ["potassium > 5 partially overlaps the high critical range", { ...potassium, value: "> 5", refRange: "3,5 - 5,1" }, unknown],
    ["potassium < 5 partially overlaps the low critical range", { ...potassium, value: "< 5", refRange: "3,5 - 5,1" }, unknown],
    ["potassium uses the table with mEq/L", { ...potassium, unit: "mEq/L" }, tableCritical],
    ["sodium uses the table with mEq/L", { ...potassium, name: "Natri", value: "150", unit: "mEq/L" }, tableCritical],
    ["bicarbonate uses the table with mEq/L", { ...potassium, name: "Bicarbonat", value: "12", unit: "mEq/L" }, tableCritical],
    ["magnesium has no table row with mEq/L", { ...potassium, name: "Magie", value: "0,4", unit: "mEq/L" }, unknown],
    ["urine glucose 30 mmol/L has no applicable table threshold", { ...potassium, name: "Glucose", value: "30", specimen: "urine" }, unknown],
    ["urine glucose 2,0 uses only the printed high threshold", { ...potassium, name: "Glucose", value: "2,0", specimen: "urine", criticalRange: "≥ 50 mmol/L" }, unknown],
    ["urine glucose 50 reaches its printed threshold", { ...potassium, name: "Glucose", value: "50", specimen: "urine", criticalRange: "≥ 50 mmol/L" }, printedCritical],
    ["platelets 150.000 in raw counts have no table row", { ...platelets, value: "150.000", unit: "/mm³" }, unknown],
    ["potassium 6,8 uses the stricter table threshold over printed ≥ 65 mmol/L", { ...potassium, criticalRange: "≥ 65 mmol/L" }, tableCritical],
    ["potassium 5,9 meets the stricter printed threshold ≥ 5,8", { ...potassium, value: "5,9", criticalRange: "≥ 5,8" }, printedCritical],
    ["potassium 5,0 discards printed ≤ 7,0 after it crosses the table high", { ...potassium, value: "5,0", refRange: "3,5 - 5,1", criticalRange: "≤ 7,0" }, normal],
    ["potassium 6,8 keeps the table after discarding printed ≤ 7,0", { ...potassium, criticalRange: "≤ 7,0" }, tableCritical],
    ["potassium 6,2 meets the table high even when two-sided printed is wider", { ...potassium, value: "6,2", refRange: "3,5 - 5,0", criticalRange: "≤ 2,5 / ≥ 6,5 mmol/L" }, tableCritical],
    ["potassium 4,1 stays normal under a wider two-sided printed range", { ...potassium, value: "4,1", refRange: "3,5 - 5,0", criticalRange: "≤ 2,5 / ≥ 6,5 mmol/L" }, normal],
    ["sodium 129 meets a tighter two-sided printed low", { ...potassium, name: "Natri", value: "129", refRange: "135 - 145", criticalRange: "≤ 130 / ≥ 155 mmol/L" }, printedCritical],
    ["sodium 129 meets a tighter printed low written with or", { ...potassium, name: "Natri", value: "129", refRange: "135 - 145", criticalRange: "<130 or >155" }, printedCritical],
    ["sodium 129 meets a tighter printed low in Japanese", { ...potassium, name: "ナトリウム", value: "129", unit: "mEq/L", refRange: "135 - 145", criticalRange: "130以下 / 155以上" }, printedCritical],
    ["sodium 129 falls back to the table when the two-sided text is unclear", { ...potassium, name: "Natri", value: "129", refRange: "135 - 145", criticalRange: "≤ 130 / call lab" }, abnormal],
    ["sodium 129 falls back to the table when the two-sided units differ", { ...potassium, name: "Natri", value: "129", refRange: "135 - 145", criticalRange: "≤ 130 mmol/L / ≥ 155 mg/dL" }, abnormal],
    ["sodium 129 ignores a printed limit behind a population label", { ...potassium, name: "Natri", value: "129", refRange: "135 - 145", criticalRange: "Children: <130 or >155" }, abnormal],
    ["sodium 129 ignores a printed limit behind a unit label", { ...potassium, name: "Natri", value: "129", refRange: "135 - 145", criticalRange: "mg/dL: <130 or >155" }, abnormal],
    ["sodium 129 reads an uppercase OR", { ...potassium, name: "Natri", value: "129", refRange: "135 - 145", criticalRange: "<130 OR >155" }, printedCritical],
    ["sodium 151 stays table-critical against a wider printed range", { ...potassium, name: "Natri", value: "151", refRange: "135 - 145", criticalRange: "≤ 120 / ≥ 160" }, tableCritical],
    ["potassium 3,0 stays table-critical against a wider printed low", { ...potassium, value: "3,0", refRange: "3,5 - 5,0", criticalRange: "≤ 2,5 / ≥ 6,5" }, tableCritical],
    ["potassium discards a printed threshold with a different unit", { ...potassium, value: "5,9", refRange: "3,5 - 6,0", criticalRange: "≥ 5,8 mg/dL" }, normal],
    ["cholesterol discards an inverted printed interval", { ...cholesterol, value: "5,9", refRange: "3,5 - 6,0", criticalRange: "7,0 - 5,8" }, normal],
    ["platelets 1 200 are critical with space grouping", { ...platelets, value: "1 200" }, tableCritical],
    ["platelets 1 200 are critical with non-breaking space grouping", { ...platelets, value: "1\u00A0200" }, tableCritical],
    ["platelets 1 200 are critical with narrow non-breaking space grouping", { ...platelets, value: "1\u202F200" }, tableCritical],
    ["platelets 1,200.0 are critical with grouping and a decimal point", { ...platelets, value: "1,200.0" }, tableCritical],
    ["platelets 1.200 are critical with an ambiguous separator", { ...platelets, value: "1.200" }, tableCritical],
    ["INR 1.200 is critical when read as a grouped integer", { ...potassium, name: "INR", unit: null, value: "1.200", refRange: "1,0 - 1,5" }, tableCritical],
    ["phosphorus 1.000 mg/dL is critical when read as a decimal", { ...potassium, name: "Phospho", unit: "mg/dL", value: "1.000" }, tableCritical],
    ["platelets 15 10^3/uL (ASCII u) are critical low", { ...platelets, value: "15", unit: "10^3/uL" }, tableCritical],
    ["platelets 15 10^3/µL (micro sign) are critical low", { ...platelets, value: "15", unit: "10^3/µL" }, tableCritical],
    ["platelets 15 10^3/μL (Greek mu) are critical low", { ...platelets, value: "15", unit: "10^3/μL" }, tableCritical],
    ["WBC 0,5 K/uL is critical low", { ...potassium, name: "WBC", value: "0,5", unit: "K/uL" }, tableCritical],
    ["WBC 7 K/uL is normal-range data without a critical flag", { ...potassium, name: "WBC", value: "7", unit: "K/uL", refRange: "4 - 11" }, normal],
    ["glucose in mg% has no table row", { ...potassium, name: "Glucose", value: "401", unit: "mg%" }, unknown],
  ] as const)("%s", (_label, item, expected) => {
    expect(classifyItem(item)).toStrictEqual(expected);
  });

  // JSON drops trailing zeroes. Use the precision documented for each row.
  const decimalPlaces = new Map([
    ["potassium:mmol/L", 1],
    ["glucose:mmol/L", 1],
    ["calcium:mmol/L", 2],
    ["calcium:mg/dL", 1],
    ["hemoglobin:g/dL", 1],
    ["wbc:×10⁹/L", 1],
    ["inr:", 1],
    ["magnesium:mmol/L", 2],
    ["magnesium:mg/dL", 1],
    ["phosphorus:mmol/L", 2],
    ["phosphorus:mg/dL", 1],
  ]);
  const rows = loadThresholds();
  const boundaries = rows.flatMap(({ analyte, names: [name], units: [unit], low, high }) => {
    const places = decimalPlaces.get(`${analyte}:${unit}`) ?? 0;
    const step = 10 ** -places;

    return ([
      ["low", low, step],
      ["high", high, -step],
    ] as const).flatMap(([side, threshold, adjustment]) =>
      threshold === undefined
        ? []
        : [{ analyte, name, unit, side, threshold, safe: (threshold + adjustment).toFixed(places) }],
    );
  });

  it("covers all 16 threshold rows and their 29 boundaries", () => {
    expect(rows).toHaveLength(16);
    expect(boundaries).toHaveLength(29);
  });

  it.each(boundaries)(
    "$analyte ($unit) is critical at its $side threshold $threshold and noncritical at $safe",
    ({ name, unit, threshold, safe }) => {
      const item = { ...potassium, name, unit };

      expect(classifyItem({ ...item, value: String(threshold) })).toStrictEqual(tableCritical);
      expect(classifyItem({ ...item, value: safe }).level).not.toBe("critical");
    },
  );
});

describe("classifyItem printed threshold with a spaced unit", () => {
  it.each(["×10^9/L", "× 10^9/L", "x 10^9/L", "10^9/L"])("tiểu cầu 700 với ngưỡng in >= 600 %s là critical theo ngưỡng in", (suffix) => {
    expect(
      classifyItem({ ...platelets, value: "700", unit: "×10^9/L", refRange: "150 - 800", criticalRange: `>= 600 ${suffix}` }),
    ).toEqual(printedCritical);
  });
});

describe("classifyItem printed threshold in a synonym unit of the same table row", () => {
  it("tiểu cầu 700 G/L với ngưỡng in >= 600 × 10^9/L là critical theo ngưỡng in", () => {
    expect(
      classifyItem({ ...platelets, value: "700", unit: "G/L", refRange: "150 - 800", criticalRange: ">= 600 × 10^9/L" }),
    ).toEqual(printedCritical);
  });

  it("đơn vị khác chỉ số thì vẫn bỏ ngưỡng in", () => {
    expect(
      classifyItem({ ...platelets, value: "700", unit: "G/L", refRange: "150 - 800", criticalRange: ">= 600 mg/dL" }),
    ).toEqual(normal);
  });
});

describe("classifyItem outside the threshold table", () => {
  it.each([
    ["cholesterol 5,8 is above the reference range < 5,2", { ...cholesterol, refRange: "< 5,2" }, abnormal],
    ["cholesterol 4,8 is within the reference range < 5,2", { ...cholesterol, value: "4,8", refRange: "< 5,2" }, normal],
    ["cholesterol with no reference range or flag", cholesterol, unknown],
    ["qualitative result with flag H", { ...cholesterol, value: "dương tính", flag: "H" }, abnormal],
    ["qualitative result without a flag", { ...cholesterol, value: "dương tính" }, unknown],
    ["flag H takes precedence over an in-range value", { ...cholesterol, value: "4,8", refRange: "< 5,2", flag: "H" }, abnormal],
    ["an unrecognized flag is ignored", { ...cholesterol, flag: "FAKE_FLAG" }, unknown],
    ["value < 0,5 is abnormal for the reference interval 0,5 - 1,0", { ...cholesterol, value: "< 0,5", refRange: "0,5 - 1,0" }, abnormal],
    ["value < 0,8 partially overlaps the reference interval 0,5 - 1,0", { ...cholesterol, value: "< 0,8", refRange: "0,5 - 1,0" }, abnormal],
  ] as const)("%s", (_label, item, expected) => {
    expect(classifyItem(item)).toStrictEqual(expected);
  });

  it.each([
    "H",
    "hH",
    "hIgH",
    "↑",
    "CAO",
    "L",
    "lL",
    "lOw",
    "↓",
    "THẤP",
  ])("treats flag %j as abnormal without a reference range", (flag) => {
    expect(classifyItem({ ...cholesterol, flag })).toStrictEqual(abnormal);
  });
});
