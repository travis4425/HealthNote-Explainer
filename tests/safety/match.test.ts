import { describe, expect, it } from "vitest";
import { lookupThreshold } from "@/lib/safety/match";

describe("lookupThreshold", () => {
  const localizedNames = [
    ["potassium", "mmol/L", "Kali", "Potassium", "钾", "カリウム", "Potasio"],
    ["sodium", "mmol/L", "Natri", "Sodium", "钠", "ナトリウム", "Sodio"],
    ["glucose", "mmol/L", "Đường huyết", "Blood glucose", "葡萄糖", "グルコース", "Glucemia"],
    ["calcium", "mmol/L", "Canxi toàn phần", "Total calcium", "总钙", "カルシウム", "Calcio total"],
    ["hemoglobin", "g/L", "Huyết sắc tố", "Hb", "血红蛋白", "ヘモグロビン", "Hemoglobina"],
    ["platelets", "×10⁹/L", "Tiểu cầu", "Platelets", "血小板计数", "血小板数", "Plaquetas"],
    ["wbc", "×10⁹/L", "Bạch cầu", "White blood cells", "白细胞", "白血球", "Glóbulos blancos"],
    ["inr", "", "Tỷ số INR", "PT INR", "国际标准化比值", "PT-INR", "INR"],
    ["magnesium", "mmol/L", "Magie", "Magnesium", "镁", "マグネシウム", "Magnesio"],
    ["phosphorus", "mmol/L", "Phospho vô cơ", "Inorganic phosphorus", "无机磷", "無機リン", "Fósforo"],
    ["bicarbonate", "mmol/L", "Bicarbonat", "CO2", "碳酸氢根", "重炭酸", "Bicarbonato"],
  ] as const;

  describe.each(localizedNames)(
    "%s names",
    (analyte, unit, vi, en, zh, ja, es) => {
      it.each([
        ["vi", vi],
        ["en", en],
        ["zh", zh],
        ["ja", ja],
        ["es", es],
      ])("matches %s name %s", (_language, name) => {
        expect(lookupThreshold(name, unit)).toMatchObject({
          kind: "found",
          row: { analyte },
        });
      });
    },
  );

  it.each([
    ["HbA1c", "g/L"],
    ["pCO2", "mmol/L"],
    ["FAKE_Panel Potassium result", "mmol/L"],
    ["FAKE_UNKNOWN_ANALYTE", "mmol/L"],
  ])("returns name_not_in_table for %s", (name, unit) => {
    expect(lookupThreshold(name, unit)).toEqual({ kind: "name_not_in_table" });
  });

  it.each(["Kali (K+)", "FAKE_LABEL (K+)"])(
    "matches a parenthetical potassium name in %s",
    (name) => {
      expect(lookupThreshold(name, "mmol/L")).toMatchObject({
        kind: "found",
        row: { analyte: "potassium" },
      });
    },
  );

  it.each([
    ["Kali", "potassium"],
    ["Natri", "sodium"],
    ["Bicarbonat", "bicarbonate"],
  ])("accepts mEq/L for %s", (name, analyte) => {
    expect(lookupThreshold(name, "mEq/L")).toMatchObject({
      kind: "found",
      row: { analyte },
    });
  });

  it.each([
    ["Magie", "mEq/L", "magnesium"],
    ["Tiểu cầu", "/mm³", "platelets"],
    ["Glucose", "mg%", "glucose"],
  ])("returns unit_not_in_table for %s in %s", (name, unit, analyte) => {
    expect(lookupThreshold(name, unit)).toEqual({
      kind: "unit_not_in_table",
      analyte,
    });
  });

  it.each([null, "", "INR", "ratio"])("matches INR with unit %j", (unit) => {
    expect(lookupThreshold("INR", unit)).toMatchObject({
      kind: "found",
      row: { analyte: "inr" },
    });
  });

  it.each([
    ["mmol/L", 3.1, 22.2],
    ["mg/dL", 55, 400],
  ] as const)("selects the glucose thresholds for %s", (unit, low, high) => {
    expect(lookupThreshold("Glucose", unit)).toMatchObject({
      kind: "found",
      row: { analyte: "glucose", low, high },
    });
  });

  it.each(["k/mm³", "10^3/mm³", "K/µL", "G/L"])("matches platelets with unit %s", (unit) => {
    expect(lookupThreshold("Platelets", unit).kind).toBe("found");
  });

  it.each(["10^9/L", "10⁹/L", "×10⁹/L", "x10^9/L"])("matches platelets and wbc with unit %s", (unit) => {
    expect(lookupThreshold("Platelets", unit).kind).toBe("found");
    expect(lookupThreshold("WBC", unit).kind).toBe("found");
  });
});
