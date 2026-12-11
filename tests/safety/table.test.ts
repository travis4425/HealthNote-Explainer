import { beforeAll, describe, expect, it } from "vitest";
import { normalizeUnit } from "@/lib/safety/normalize";
import { loadThresholds, type ThresholdRow } from "@/lib/safety/table";

describe("loadThresholds with the repository table", () => {
  const expectedRows = [
    ["potassium", "mmol/L", 3, 6],
    ["sodium", "mmol/L", 125, 150],
    ["glucose", "mmol/L", 3.1, 22.2],
    ["glucose", "mg/dL", 55, 400],
    ["calcium", "mmol/L", 1.75, 2.86],
    ["calcium", "mg/dL", 7, 11.5],
    ["hemoglobin", "g/L", 70, 200],
    ["hemoglobin", "g/dL", 7, 20],
    ["platelets", "×10⁹/L", 20, 1000],
    ["wbc", "×10⁹/L", 1, 50],
    ["inr", "", undefined, 4],
    ["magnesium", "mmol/L", 0.42, 1.93],
    ["magnesium", "mg/dL", 1, 4.7],
    ["phosphorus", "mmol/L", 0.33, undefined],
    ["phosphorus", "mg/dL", 1, undefined],
    ["bicarbonate", "mmol/L", 12, 40],
  ] as const;

  let rows: ThresholdRow[];

  beforeAll(() => {
    rows = loadThresholds();
  });

  it("contains exactly the rows and 11 analytes in design section 3", () => {
    expect(rows).toHaveLength(expectedRows.length);
    expect(new Set(rows.map((row) => row.analyte))).toEqual(
      new Set(expectedRows.map(([analyte]) => analyte)),
    );
  });

  it.each(expectedRows)(
    "has the documented thresholds and an HTTPS source for %s in %j",
    (analyte, unit, low, high) => {
      const row = rows.find(
        (candidate) =>
          candidate.analyte === analyte &&
          candidate.units.some(
            (alias: string) => normalizeUnit(alias) === normalizeUnit(unit),
          ),
      );

      expect(row).toBeDefined();
      expect(row?.low).toBe(low);
      expect(row?.high).toBe(high);
      expect(row?.sources).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ url: expect.stringMatching(/^https:\/\//) }),
        ]),
      );
    },
  );
});

describe("loadThresholds with supplied data", () => {
  const row: ThresholdRow = {
    analyte: "potassium",
    names: ["FAKE_POTASSIUM"],
    units: ["mmol/L"],
    low: 3,
    high: 6,
    sources: [{ code: "FAKE_SOURCE", url: "https://example.com/FAKE_SOURCE" }],
  };
  const sodiumRow: ThresholdRow = {
    ...row,
    analyte: "sodium",
    names: ["FAKE_SODIUM"],
    low: 125,
    high: 150,
  };

  it("accepts valid rows that share a unit across analytes", () => {
    expect(loadThresholds([row, sodiumRow])).toHaveLength(2);
  });

  it("rejects a row with no source", () => {
    expect(() => loadThresholds([{ ...row, sources: undefined }])).toThrow();
    expect(() => loadThresholds([{ ...row, sources: [] }])).toThrow();
  });

  it("rejects a source that is not a URL", () => {
    const sources = [{ code: "FAKE_SOURCE", url: "FAKE_NOT_A_URL" }];

    expect(() => loadThresholds([{ ...row, sources }])).toThrow();
  });

  it.each([6, 7])("rejects low %s when high is 6", (low) => {
    expect(() => loadThresholds([{ ...row, low }])).toThrow();
  });

  it("rejects duplicate analyte and unit pairs", () => {
    expect(() =>
      loadThresholds([row, { ...row, names: ["FAKE_OTHER_POTASSIUM_NAME"] }]),
    ).toThrow();
  });

  it("rejects an empty table", () => {
    expect(() => loadThresholds([])).toThrow();
  });

  it("rejects a row with no threshold", () => {
    expect(() => loadThresholds([{ ...row, low: undefined, high: undefined }])).toThrow();
  });

  it("rejects an empty unit for anything but INR", () => {
    expect(() => loadThresholds([{ ...row, units: ["mmol/L", ""] }])).toThrow();
    expect(() => loadThresholds([{ ...row, units: [" "] }])).toThrow();
  });

  it("rejects a name shared by two analytes", () => {
    expect(() =>
      loadThresholds([row, { ...sodiumRow, names: row.names }]),
    ).toThrow();
  });
});
