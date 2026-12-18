import { describe, expect, it } from "vitest";
import { LANGS } from "@/i18n";
import { DANGER_SPOKEN } from "@/i18n/danger";

describe("DANGER_SPOKEN", () => {
  it("đủ 5 ngôn ngữ, không rỗng, không mg, chỉ vi có số 115", () => {
    expect(Object.keys(DANGER_SPOKEN).sort()).toEqual([...LANGS].sort());
    for (const lang of LANGS) {
      const s = DANGER_SPOKEN[lang];
      expect(s.length).toBeGreaterThan(0);
      expect(s).not.toMatch(/mg/i);
      const digits = s.match(/\d+/g) ?? [];
      expect(digits).toEqual(lang === "vi" ? ["115"] : []);
    }
  });
});
