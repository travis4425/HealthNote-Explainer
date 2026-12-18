import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = {
      generateContent: generateContentMock,
    };
  },
}));

import { POST } from "@/app/api/v1/explain/route";

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {},
  method = "POST",
): Request {
  return new Request("http://localhost:3000/api/v1/explain", {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body:
      method === "GET"
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
  });
}

function makeItem(overrides: Record<string, unknown> = {}) {
  return {
    id: "FAKE_ITEM_1",
    name: "Kali",
    value: "6,8",
    unit: "mmol/L",
    refRange: "3,5 - 5,1",
    flag: "H",
    criticalRange: null,
    specimen: "blood",
    ...overrides,
  };
}

describe("POST /api/v1/explain", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("returns critical with causes[0].basis === 'table' for Kali 6,8 mmol/L and omits explanations/conclusion", async () => {
    const res = await POST(
      makeRequest(
        {
          lang: "vi",
          items: [makeItem()],
          conclusions: [],
        },
        { "x-forwarded-for": "FAKE_IP_EXP_CRIT" },
      ),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = await res.json();
    expect(body.sessionLevel).toBe("critical");
    expect(body.items).toEqual([{ id: "FAKE_ITEM_1", level: "critical" }]);
    expect(body.causes).toEqual([
      { type: "item", itemId: "FAKE_ITEM_1", basis: "table" },
    ]);
    expect(body).not.toHaveProperty("explanations");
    expect(body).not.toHaveProperty("conclusion");
  });

  it("strips unknown sessionLevel/level fields and still classifies critical", async () => {
    const res = await POST(
      makeRequest(
        {
          lang: "vi",
          sessionLevel: "normal",
          items: [makeItem({ level: "normal" })],
          conclusions: [],
        },
        { "x-forwarded-for": "FAKE_IP_EXP_STRIP" },
      ),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = await res.json();
    expect(body.sessionLevel).toBe("critical");
    expect(body.items).toEqual([{ id: "FAKE_ITEM_1", level: "critical" }]);
    expect(body.causes[0].basis).toBe("table");
  });

  it("returns abnormal without causes for cholesterol 5,8 with refRange < 5,2", async () => {
    const res = await POST(
      makeRequest(
        {
          lang: "vi",
          items: [
            makeItem({
              id: "FAKE_CHOL_1",
              name: "Cholesterol toàn phần",
              value: "5,8",
              unit: "mmol/L",
              refRange: "< 5,2",
              flag: "H",
              criticalRange: null,
            }),
          ],
          conclusions: [],
        },
        { "x-forwarded-for": "FAKE_IP_EXP_ABN" },
      ),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = await res.json();
    expect(body).toEqual({
      sessionLevel: "abnormal",
      items: [{ id: "FAKE_CHOL_1", level: "abnormal" }],
    });
    expect(body).not.toHaveProperty("causes");
  });

  it("returns 400 BAD_REQUEST when exceeding 480 items, 4 conclusions, or 4000 chars per conclusion", async () => {
    const tooManyItems = Array.from({ length: 481 }, (_, i) =>
      makeItem({ id: `FAKE_ITEM_${i}` }),
    );
    const resItems = await POST(
      makeRequest(
        { lang: "vi", items: tooManyItems, conclusions: [] },
        { "x-forwarded-for": "FAKE_IP_EXP_481" },
      ),
    );
    expect(resItems.status).toBe(400);
    expect(resItems.headers.get("Cache-Control")).toBe("no-store");
    expect(await resItems.json()).toEqual({
      error: { code: "BAD_REQUEST", retryable: false },
    });

    const tooManyConclusions = Array.from({ length: 5 }, (_, i) => ({
      pageId: `FAKE_PAGE_${i}`,
      text: "FAKE_CONCLUSION",
    }));
    const resConcs = await POST(
      makeRequest(
        { lang: "vi", items: [makeItem()], conclusions: tooManyConclusions },
        { "x-forwarded-for": "FAKE_IP_EXP_5C" },
      ),
    );
    expect(resConcs.status).toBe(400);
    expect(resConcs.headers.get("Cache-Control")).toBe("no-store");
    expect(await resConcs.json()).toEqual({
      error: { code: "BAD_REQUEST", retryable: false },
    });

    const resLongConc = await POST(
      makeRequest(
        {
          lang: "vi",
          items: [makeItem()],
          conclusions: [{ pageId: "FAKE_PAGE_1", text: "a".repeat(4001) }],
        },
        { "x-forwarded-for": "FAKE_IP_EXP_4001" },
      ),
    );
    expect(resLongConc.status).toBe(400);
    expect(resLongConc.headers.get("Cache-Control")).toBe("no-store");
    expect(await resLongConc.json()).toEqual({
      error: { code: "BAD_REQUEST", retryable: false },
    });
  });

  it("never leaks FAKE_MARK in item name or value to stdout, stderr, or console.*", async () => {
    const stdoutSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = vi
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);
    const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const consoleWarnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => {});

    const res = await POST(
      makeRequest(
        {
          lang: "vi",
          items: [
            makeItem({
              id: "FAKE_MARK_ID",
              name: "FAKE_MARK_NAME",
              value: "FAKE_MARK_VALUE",
            }),
          ],
          conclusions: [],
        },
        { "x-forwarded-for": "FAKE_IP_EXP_LEAK" },
      ),
    );
    expect(res.status).toBe(200);

    const allOutputs = [
      ...stdoutSpy.mock.calls.map((c) => String(c[0])),
      ...stderrSpy.mock.calls.map((c) => String(c[0])),
      ...consoleLogSpy.mock.calls.map((c) => c.join(" ")),
      ...consoleErrorSpy.mock.calls.map((c) => c.join(" ")),
      ...consoleWarnSpy.mock.calls.map((c) => c.join(" ")),
    ];
    for (const line of allOutputs) {
      expect(line).not.toContain("FAKE_MARK");
    }
    expect(consoleLogSpy).not.toHaveBeenCalled();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(consoleWarnSpy).not.toHaveBeenCalled();
  });

  it("processes 480 items in under 1 second", async () => {
    const maxItems = Array.from({ length: 480 }, (_, i) =>
      makeItem({
        id: `FAKE_PERF_${i}`,
        name: "Cholesterol toàn phần",
        value: "5,8",
        unit: "mmol/L",
        refRange: "< 5,2",
        flag: "H",
      }),
    );

    const start = performance.now();
    const res = await POST(
      makeRequest(
        { lang: "vi", items: maxItems, conclusions: [] },
        { "x-forwarded-for": "FAKE_IP_EXP_480" },
      ),
    );
    const elapsedMs = performance.now() - start;

    expect(res.status).toBe(200);
    expect(elapsedMs).toBeLessThan(1000);
    const body = await res.json();
    expect(body.sessionLevel).toBe("abnormal");
    expect(body.items).toHaveLength(480);
  });

  it("Kết luận chữ có Từ khoá nặng làm Phiên nguy hiểm dù bảng bình thường (không có Mục)", async () => {
    const text = "Không thấy hạch. Nghi ngờ ác tính.";
    const res = await POST(
      makeRequest(
        {
          lang: "vi",
          items: [],
          conclusions: [{ pageId: "FAKE_PAGE_2", text }],
        },
        { "x-forwarded-for": "FAKE_IP_C1" },
      ),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.sessionLevel).toBe("critical");
    expect(body.causes).toEqual([
      {
        type: "clause",
        pageId: "FAKE_PAGE_2",
        keywordId: "K01",
        start: 17,
        end: 33,
      },
    ]);
    expect(text.slice(body.causes[0].start, body.causes[0].end)).toBe(
      "Nghi ngờ ác tính",
    );
    expect(body).not.toHaveProperty("explanations");
  });

  it("câu phủ định không nâng mức", async () => {
    const res = await POST(
      makeRequest(
        {
          lang: "vi",
          items: [],
          conclusions: [
            { pageId: "FAKE_PAGE_1", text: "Không thấy tế bào ác tính." },
          ],
        },
        { "x-forwarded-for": "FAKE_IP_C2" },
      ),
    );
    const body = await res.json();
    expect(body.sessionLevel).toBe("normal");
    expect(body).not.toHaveProperty("causes");
  });
});
