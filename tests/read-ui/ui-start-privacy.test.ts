import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StartScreen } from "@/app/_components/StartScreen";
import { MESSAGES, LANGS } from "@/i18n";
import { UI_START } from "@/i18n/ui-start";

const html = (lang: (typeof LANGS)[number], captureEnabled: boolean) =>
  renderToStaticMarkup(
    createElement(StartScreen, { t: MESSAGES[lang], lang, ageOk: false, onLang: () => {}, onAge: () => {}, onStart: () => {}, captureEnabled }),
  );

describe("chữ quyền riêng tư theo ENABLE_CAPTURE", () => {
  it.each(LANGS)("%s: tắt chụp chỉ hiện câu demo, không nhắc gửi ảnh; bật chụp hiện câu về ảnh", (lang) => {
    const u = UI_START[lang];
    const off = html(lang, false);
    expect(off).toContain(u.privDemo);
    expect(off).not.toContain(u.privLine1);
    const on = html(lang, true);
    expect(on).toContain(u.privLine1);
    expect(on).not.toContain(u.privDemo);
  });
});
