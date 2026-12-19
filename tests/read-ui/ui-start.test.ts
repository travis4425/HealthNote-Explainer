import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { StartScreen } from "@/app/_components/StartScreen";
import { LANGS, MESSAGES } from "@/i18n";
import { UI_START } from "@/i18n/ui-start";

type El = ReactElement<Record<string, unknown>>;
function find(node: ReactNode, pred: (e: El) => boolean, out: El[] = []): El[] {
  if (!isValidElement(node)) return out;
  const e = node as El;
  if (pred(e)) out.push(e);
  Children.forEach(e.props.children as ReactNode, (c) => void find(c, pred, out));
  return out;
}
const render = (over: { lang?: "ja" | "vi"; ageOk?: boolean } = {}) => {
  const p = { t: MESSAGES[over.lang ?? "vi"], lang: over.lang ?? "vi", ageOk: over.ageOk ?? false, onLang: vi.fn(), onAge: vi.fn(), onStart: vi.fn() };
  return { p, tree: StartScreen(p) as ReactNode };
};

describe("ui-start i18n", () => {
  it("5 ngôn ngữ cùng khoá, không rỗng", () => {
    const keys = Object.keys(UI_START.vi).sort();
    for (const lang of LANGS) {
      expect(Object.keys(UI_START[lang]).sort()).toEqual(keys);
      for (const k of keys) expect((UI_START[lang] as Record<string, string>)[k].trim().length, `${lang}.${k}`).toBeGreaterThan(0);
      expect(UI_START[lang].privLine1).toContain("Gemini");
    }
  });
});

describe("StartScreen", () => {
  it("5 nút ngôn ngữ gọi onLang", () => {
    const { p, tree } = render();
    const btns = find(tree, (e) => e.type === "button" && typeof e.props.lang === "string");
    expect(btns).toHaveLength(5);
    (btns[1].props.onClick as () => void)();
    expect(p.onLang).toHaveBeenCalledWith(LANGS[1]);
  });

  it("nút bắt đầu khoá tới khi tick tuổi, rồi gọi onStart", () => {
    const off = find(render().tree, (e) => e.props.className === "btn block")[0];
    expect(off.props.disabled).toBe(true);
    const { p, tree } = render({ ageOk: true });
    const on = find(tree, (e) => e.props.className === "btn block")[0];
    expect(on.props.disabled).toBe(false);
    (on.props.onClick as () => void)();
    expect(p.onStart).toHaveBeenCalled();
  });

  it("link độ chính xác mang lang hiện tại", () => {
    const a = find(render({ lang: "ja" }).tree, (e) => e.type === "a")[0];
    expect(a.props.href).toBe("/accuracy?lang=ja");
  });

  it("ageOk false thì lý do hiện, true thì ẩn", () => {
    expect(find(render().tree, (e) => e.props.id === "start-reason")[0].props.hidden).toBe(false);
    expect(find(render({ ageOk: true }).tree, (e) => e.props.id === "start-reason")[0].props.hidden).toBe(true);
  });
});
