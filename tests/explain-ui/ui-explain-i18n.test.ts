import { describe, expect, it } from "vitest";
import { UI_EXPLAIN } from "@/i18n/ui-explain";

describe("UI_EXPLAIN", () => {
  it("5 ng�n ng? c�ng kho�, kh�ng r?ng", () => {
    const keys = Object.keys(UI_EXPLAIN.en).sort();
    expect(Object.keys(UI_EXPLAIN).sort()).toEqual(["en", "es", "ja", "vi", "zh"]);
    for (const t of Object.values(UI_EXPLAIN)) {
      expect(Object.keys(t).sort()).toEqual(keys);
      for (const v of Object.values(t)) expect(v.trim()).not.toBe("");
    }
  });
});
