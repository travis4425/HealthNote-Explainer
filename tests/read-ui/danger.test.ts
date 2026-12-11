import { describe, expect, it } from "vitest";
import { LANGS, MESSAGES } from "@/i18n";
import { buildExplainBody, clauseQuotes, dangerRows, parseExplainResponse, submitExplain, unknownRows } from "@/lib/client/explain";
import type { Item } from "@/lib/types";

const item = (id: string, over: Partial<Item> = {}): Item => ({
  id, pageId: "p1", name: `FAKE_${id}`, value: "6,8", unit: "mmol/L", refRange: "3,5 - 5,1", flag: "H",
  criticalRange: null, specimen: "blood", confidence: 0.9, edited: false, ...over,
});
const items = [item("a"), item("b"), item("c")];

describe("explain client", () => {
  it("buildExplainBody chỉ gửi trường hợp đồng, không có trường mức", () => {
    const body = buildExplainBody([{ ...item("a"), level: "critical", sessionLevel: "critical" } as Item], [{ pageId: "p1", text: "FAKE_x" }]);
    expect(Object.keys(body.items[0]).sort()).toEqual(
      ["criticalRange", "flag", "id", "name", "refRange", "specimen", "unit", "value"],
    );
    expect(JSON.stringify(body)).not.toMatch(/level|confidence|box/i);
  });

  it("dangerRows chọn đúng Mục theo causes (bỏ qua cause câu)", () => {
    const rows = dangerRows(items, [
      { type: "item", itemId: "c", basis: "printed" },
      { type: "clause", pageId: "p1", start: 0, end: 4, keywordId: "K01" },
    ]);
    expect(rows.map((r) => r.id)).toEqual(["c"]);
  });

  it("unknownRows chọn Mục mức unknown", () => {
    const levels = [{ id: "a", level: "normal" as const }, { id: "b", level: "unknown" as const }];
    expect(unknownRows(items, levels).map((r) => r.id)).toEqual(["b"]);
  });

  it("parseExplainResponse nhận khuôn đúng, từ chối khuôn sai", () => {
    const ok = parseExplainResponse({
      sessionLevel: "critical",
      items: [{ id: "a", level: "critical" }],
      causes: [{ type: "item", itemId: "a", basis: "printed" }],
    });
    expect(ok?.level).toBe("critical");
    expect(parseExplainResponse({ sessionLevel: "abnormal", items: [] })).toEqual({ level: "abnormal", items: [] });
    expect(parseExplainResponse({ sessionLevel: "critical", items: [] })).toBeNull();
    expect(parseExplainResponse({ sessionLevel: "critical", items: [], causes: [] })).toBeNull();
    expect(parseExplainResponse({ sessionLevel: "panic", items: [] })).toBeNull();
    expect(parseExplainResponse(null)).toBeNull();
  });

  it("khoá màn nguy hiểm có đủ 5 ngôn ngữ, số 115 giữ nguyên", () => {
    for (const lang of LANGS) {
      for (const k of ["dgH", "dgOr", "dgPrinted", "dgStamp", "dgUnknown", "dgBring", "dgListen", "dgDisc", "explainBtn", "explainBusy", "explainDone"] as const) {
        expect(MESSAGES[lang][k].trim().length, `${lang}.${k}`).toBeGreaterThan(0);
      }
      expect(MESSAGES[lang].dgCall).toContain("115");
    }
  });
});

describe("submitExplain lỗi", () => {
  const input = { lang: "vi" as const, items: [], conclusions: [] };
  const json = (body: unknown, status: number) => Promise.resolve(new Response(JSON.stringify(body), { status }));

  it.each([
    [() => json({ error: { code: "RATE_LIMITED", retryable: true } }, 429), "RATE_LIMITED"],
    [() => json("FAKE_NOT_JSON_SHAPE", 500), "INTERNAL"],
    [() => json({ sessionLevel: "critical", items: [] }, 200), "UPSTREAM_BAD_OUTPUT"],
    [() => Promise.reject(new Error("FAKE_NET")), "NETWORK"],
  ])("trả kind %#", async (fetchImpl, kind) => {
    const out = await submitExplain({ ...input, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(out).toEqual({ ok: false, kind });
  });

  it("quá hạn là TIMEOUT", async () => {
    const fetchImpl = ((_u: string, init: RequestInit) =>
      new Promise((_r, reject) => init.signal?.addEventListener("abort", () => reject(new Error("abort"))))) as unknown as typeof fetch;
    expect(await submitExplain({ ...input, fetchImpl, timeoutMs: 5 })).toEqual({ ok: false, kind: "TIMEOUT" });
  });
});

describe("clauseQuotes", () => {
  it("cắt đúng mệnh đề theo start, end và bỏ trùng", () => {
    const text = "Không thấy hạch. Nghi ngờ ác tính.";
    const cause = { type: "clause" as const, pageId: "p1", start: 17, end: 33, keywordId: "K01" };
    expect(clauseQuotes([{ pageId: "p1", text }], [cause, cause])).toEqual(["Nghi ngờ ác tính"]);
    expect(clauseQuotes([{ pageId: "FAKE_OTHER", text }], [cause])).toEqual([]);
  });
});
