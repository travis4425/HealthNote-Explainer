import { describe, expect, it } from "vitest";
import { LANGS } from "@/i18n";
import { UI_REVIEW } from "@/i18n/ui-review";

describe("ui-review i18n", () => {
  it("5 ngôn ngữ cùng khóa, không rỗng", () => {
    const keys = Object.keys(UI_REVIEW.vi).sort();
    expect(keys.length).toBeGreaterThan(0);
    for (const lang of LANGS) {
      expect(Object.keys(UI_REVIEW[lang]).sort()).toEqual(keys);
      for (const k of keys) expect((UI_REVIEW[lang] as Record<string, string>)[k].trim()).not.toBe("");
    }
  });
});
