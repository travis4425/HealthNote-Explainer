import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DangerScreen } from "@/app/_components/DangerScreen";
import { LANGS, MESSAGES } from "@/i18n";
import { DANGER_SPOKEN } from "@/i18n/danger";
import type { Item } from "@/lib/types";

const spoken: string[] = [];
vi.mock("@/app/_components/SpeakButton", () => ({
  SpeakButton: ({ text }: { text: string }) => {
    spoken.push(text);
    return createElement("i", { "data-speak": text });
  },
}));

const item: Item = {
  id: "a", pageId: "p1", name: "FAKE_NAME", value: "9,9", unit: "mmol/L", refRange: "3,5 - 5,1", flag: "H",
  criticalRange: null, specimen: "blood", confidence: 0.9, edited: false,
};

describe("DangerScreen đọc to", () => {
  it.each(LANGS)("%s: nút nhận đúng câu cố định, không lộ Mục/trích dẫn, chữ trên màn giữ nguyên", (lang) => {
    spoken.length = 0;
    const html = renderToStaticMarkup(
      createElement(DangerScreen, { t: MESSAGES[lang], lang, rows: [item], unknown: [], quotes: ["FAKE_QUOTE"] }),
    );
    expect(spoken).toEqual([DANGER_SPOKEN[lang]]);
    expect(html).toContain("data-speak");
    expect(html).toContain(MESSAGES[lang].dgH);
    expect(html).toContain(MESSAGES[lang].dgBring);
    for (const secret of ["FAKE_NAME", "9,9", "FAKE_QUOTE"]) expect(spoken[0]).not.toContain(secret);
  });

  it("không tự phát khi render", () => {
    const speak = vi.fn();
    vi.stubGlobal("window", { speechSynthesis: { speak } });
    renderToStaticMarkup(createElement(DangerScreen, { t: MESSAGES.en, lang: "en", rows: [], unknown: [], quotes: [] }));
    vi.unstubAllGlobals();
    expect(speak).not.toHaveBeenCalled();
  });
});
