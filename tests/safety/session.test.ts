import { describe, expect, it } from "vitest";
import { analyzeSession } from "@/lib/safety/index";

const normal = {
  id: "FAKE_NORMAL",
  name: "Kali",
  value: "4,0",
  unit: "mmol/L",
  refRange: "3,5 - 5,1",
  flag: null,
  criticalRange: null,
  specimen: "blood" as const,
};
const unknown = { ...normal, id: "FAKE_UNKNOWN", value: "dương tính", refRange: null };
const abnormal = { ...normal, id: "FAKE_ABNORMAL", value: "5,5" };
const tableCritical = { ...normal, id: "FAKE_TABLE_CRITICAL", value: "6,8" };
const printedCritical = { ...normal, id: "FAKE_PRINTED_CRITICAL", value: "5,9", criticalRange: "≥ 5,8" };

describe("analyzeSession", () => {
  it.each([
    ["an empty session is normal", [], "normal"],
    ["a session with only normal items is normal", [normal], "normal"],
    ["unknown takes precedence over normal", [unknown, normal], "unknown"],
    ["abnormal takes precedence over unknown and normal", [normal, abnormal, unknown], "abnormal"],
    ["critical takes precedence over abnormal, unknown and normal", [abnormal, normal, tableCritical, unknown], "critical"],
  ])("%s", (_label, items, expected) => {
    expect(analyzeSession(items).sessionLevel).toBe(expected);
  });

  it.each([
    ["a claimed critical level cannot raise a normal result", normal, "critical", "normal"],
    ["a claimed normal level cannot mask a critical result", tableCritical, "normal", "critical"],
  ])("%s", (_label, item, level, expected) => {
    const input = { ...item, level };
    const result = analyzeSession([input]);

    expect(result.sessionLevel).toBe(expected);
    expect(result.items).toStrictEqual([{ id: item.id, level: expected }]);
  });

  it("returns each item level and only critical causes with the corresponding basis", () => {
    const result = analyzeSession([normal, printedCritical, unknown, tableCritical, abnormal]);

    expect(result.items).toHaveLength(5);
    expect(result.items).toEqual(expect.arrayContaining([
      { id: normal.id, level: "normal" },
      { id: printedCritical.id, level: "critical" },
      { id: unknown.id, level: "unknown" },
      { id: tableCritical.id, level: "critical" },
      { id: abnormal.id, level: "abnormal" },
    ]));
    expect(result.causes).toHaveLength(2);
    expect(result.causes).toEqual(expect.arrayContaining([
      { type: "item", itemId: printedCritical.id, basis: "printed" },
      { type: "item", itemId: tableCritical.id, basis: "table" },
    ]));
  });

  it("analyzes 480 items in under 200 ms, including a critical last item", () => {
    const items = Array.from({ length: 480 }, (_, index) => ({
      ...(index === 479 ? tableCritical : normal),
      id: `FAKE_PERFORMANCE_${index}`,
    }));

    const start = performance.now();
    const result = analyzeSession(items);
    const elapsed = performance.now() - start;

    expect(result.items).toHaveLength(480);
    expect(result.sessionLevel).toBe("critical");
    expect(elapsed).toBeLessThan(200);
  });
});
