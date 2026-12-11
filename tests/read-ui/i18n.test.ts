import { describe, expect, it } from "vitest";
import { LANGS, MESSAGES, format } from "@/i18n";
import { MESSAGE_KEYS } from "@/i18n/types";
import { ErrorCodeSchema } from "@/lib/types";
import { errorKeys } from "@/lib/client/read";

describe("i18n", () => {
  it("mọi khoá có đủ 5 ngôn ngữ, không rỗng, không thừa khoá", () => {
    expect([...LANGS].sort()).toEqual(["en", "es", "ja", "vi", "zh"]);
    for (const lang of LANGS) {
      expect(Object.keys(MESSAGES[lang]).sort(), lang).toEqual([...MESSAGE_KEYS].sort());
      for (const key of MESSAGE_KEYS) expect(MESSAGES[lang][key].trim().length, `${lang}.${key}`).toBeGreaterThan(0);
    }
  });

  it("chuỗi có chỗ trống giữ đủ {model} {date} {n} ở mọi ngôn ngữ", () => {
    for (const lang of LANGS) {
      expect(MESSAGES[lang].prerecorded).toContain("{model}");
      expect(MESSAGES[lang].prerecorded).toContain("{date}");
      expect(MESSAGES[lang].liveLeft).toContain("{n}");
    }
    expect(format(MESSAGES.vi.liveLeft, { n: 3 })).toBe("còn 3 lượt hôm nay (ước tính)");
  });

  it("mã lỗi chỉ ánh xạ sang khoá chuỗi có thật, không hiện mã thô", () => {
    for (const code of [...ErrorCodeSchema.options, "TIMEOUT", "NETWORK"] as const) {
      const { title, desc } = errorKeys(code);
      for (const lang of LANGS) {
        for (const text of [MESSAGES[lang][title], MESSAGES[lang][desc]]) {
          expect(text).toBeTruthy();
          expect(text).not.toContain(code);
        }
      }
    }
  });
});
