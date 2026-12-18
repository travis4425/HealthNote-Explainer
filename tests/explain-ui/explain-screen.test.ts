import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ExplainScreen } from "@/app/_components/ExplainScreen";
import { EXPLAIN_MESSAGES } from "@/i18n/explain";
import { parseExplainResponse } from "@/lib/client/explain";
import type { ExplainResult } from "@/lib/client/explain";
import type { Item } from "@/lib/types";

const item = (id: string, over: Partial<Item> = {}): Item => ({
  id, pageId: "p1", name: `FAKE_${id}`, value: "5,8", unit: "mmol/L", refRange: "< 5,2", flag: "H",
  criticalRange: null, specimen: "blood", confidence: 0.9, edited: false, ...over,
});
const explanation = {
  direction: "high" as const,
  whatIs: "FAKE_whatIs một loại chất béo.",
  questions: ["FAKE_Vì sao chỉ số này cao hơn?"],
  phonetic: "FAKE_fo-nê-tic",
  source: { id: "s1", url: "https://example.org/FAKE", attribution: "FAKE_Courtesy of Nobody" },
};
const x = EXPLAIN_MESSAGES.vi;
const render = (result: ExplainResult | null, items: Item[], extra: object = {}) =>
  renderToStaticMarkup(
    createElement(ExplainScreen, {
      lang: "vi", items, result: result as never, conclusions: [{ pageId: "p1", text: "Không thấy FAKE_ác tính. Hết." }], ...extra,
    }),
  );

describe("ExplainScreen", () => {
  it("happy: whatIs, phonetic, link noopener, disclaimer, so với phiếu", () => {
    const html = render({ level: "abnormal", items: [{ id: "a", level: "abnormal", explanation }] }, [item("a")]);
    expect(html).toContain(explanation.whatIs);
    expect(html).toContain(explanation.phonetic);
    expect(html).toMatch(/<a [^>]*href="https:\/\/example.org\/FAKE"[^>]*rel="noopener noreferrer"/);
    expect(html).toContain(explanation.source.attribution);
    expect(html).toContain(x.disc);
    expect(html).toContain("cao hơn khoảng in trên phiếu");
    expect(html).toContain(x.save);
    expect(html).not.toMatch(/bình thường hoàn toàn|không sao/i);
  });

  it.each(["unknown_level", "no_source", "no_direction", "filtered"] as const)("reason %s: đúng câu của nó, không có chữ giải thích", (reason) => {
    const html = render({ level: "abnormal", items: [{ id: "a", level: "abnormal", explanation: null, reason }] }, [item("a")]);
    expect(html).toContain(x[reason]);
    for (const other of ["unknown_level", "no_source", "no_direction", "filtered"] as const) {
      if (other !== reason) expect(html).not.toContain(x[other]);
    }
    expect(html).not.toContain(explanation.whatIs);
    expect(html).not.toContain(x.save);
  });

  it("lớp lọc thứ hai: whatIs có chỉ dẫn dùng thuốc kèm liều thì hiện câu 'filtered', không hiện chữ đó", () => {
    const bad = { ...explanation, whatIs: "Hãy uống 500 mg FAKE_A hai lần mỗi ngày." };
    const html = render({ level: "abnormal", items: [{ id: "a", level: "abnormal", explanation: bad }] }, [item("a")]);
    expect(html).toContain(x.filtered);
    expect(html).not.toContain("500 mg");
  });

  it("verbatim giữ nguyên kèm câu hỏi bác sĩ; fallback; old shape không crash", () => {
    const html = render(
      { level: "normal", items: [{ id: "a", level: "normal" }], conclusion: { verbatim: [{ pageId: "p1", start: 0, end: 24 }], rest: { kind: "fallback" } } },
      [item("a")],
    );
    expect(html).toContain("Không thấy FAKE_ác tính");
    expect(html).toContain(x.conclAsk);
    expect(html).toContain(x.restFallback);
    expect(html).toContain(x.no_source); // old shape: không có explanations => no_source
  });

  it("lỗi route: còn bảng đã dò, hỏi bác sĩ và nút thử lại", () => {
    const html = render(null, [item("a")], { error: { title: "FAKE_T", desc: "FAKE_D" } });
    expect(html).toContain("FAKE_a");
    expect(html).toContain(x.failLevel);
    expect(html).toContain(x.retry);
    expect(html).toContain("FAKE_T");
  });
});

describe("parseExplainResponse mở rộng", () => {
  it("từ chối explanation sai khuôn hoặc url không https; nhận khuôn đúng", () => {
    const base = { sessionLevel: "abnormal", items: [{ id: "a", level: "abnormal", explanation }] };
    expect(parseExplainResponse(base)?.items[0].explanation?.whatIs).toBe(explanation.whatIs);
    expect(parseExplainResponse({ ...base, items: [{ id: "a", level: "abnormal", explanation: { ...explanation, whatIs: 1 } }] })).toBeNull();
    expect(parseExplainResponse({ ...base, items: [{ id: "a", level: "abnormal", explanation: { ...explanation, source: { ...explanation.source, url: "javascript:alert(1)" } } }] })).toBeNull();
    expect(parseExplainResponse({ ...base, conclusion: { verbatim: [], rest: { kind: "bogus" } } })).toBeNull();
    expect(parseExplainResponse({ ...base, conclusion: null })).not.toBeNull();
  });
});
