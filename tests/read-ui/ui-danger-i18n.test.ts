import { describe, expect, it } from "vitest";
import { LANGS } from "@/i18n";
import { UI_DANGER } from "@/i18n/ui-danger";

describe("UI_DANGER i18n", () => {
  it("5 ngôn ngữ cùng khoá, không rỗng", () => {
    const keys = Object.keys(UI_DANGER.en).sort();
    expect(keys.length).toBeGreaterThan(0);
    for (const lang of LANGS) {
      expect(Object.keys(UI_DANGER[lang]).sort()).toEqual(keys);
      for (const k of keys) expect(UI_DANGER[lang][k as keyof typeof UI_DANGER.en].trim()).not.toBe("");
    }
  });
});
