import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QuestionsPrint } from "@/app/_components/QuestionsPrint";

describe("QuestionsPrint", () => {
  it("bỏ câu có liều dùng, giữ câu sạch, có tên mục và disclaimer", () => {
    const html = renderToStaticMarkup(
      createElement(QuestionsPrint, {
        lang: "vi",
        groups: [
          { id: "a", name: "FAKE_Mục A", questions: ["Hãy uống 500 mg mỗi ngày.", "FAKE_Vì sao chỉ số này cao hơn?"] },
          { id: "b", name: "FAKE_Mục B", questions: ["Tiêm 10 mg ngay."] },
        ],
      }),
    );
    expect(html).toContain("FAKE_Vì sao chỉ số này cao hơn?");
    expect(html).toContain("FAKE_Mục A");
    expect(html).not.toContain("500 mg");
    expect(html).not.toContain("FAKE_Mục B");
    expect(html).toContain("không phải chẩn đoán");
    expect(html).toContain("print-area");
  });
});
