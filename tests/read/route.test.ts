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

import { POST } from "@/app/api/v1/read/route";
import { DAILY_LIVE_CALL_BUDGET } from "@/lib/server/env";
import { MAX_BODY_BYTES } from "@/lib/server/guard";

function makePngBase64(width: number, height: number, marker?: string): string {
  const extra = marker ? Buffer.from(marker, "utf8") : Buffer.alloc(0);
  const buf = Buffer.alloc(29 + extra.length);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  if (extra.length > 0) {
    extra.copy(buf, 29);
  }
  return buf.toString("base64");
}

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {},
  method = "POST",
): Request {
  return new Request("http://localhost:3000/api/v1/read", {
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

function expectSecurityHeaders(res: Response): void {
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
}

const VALID_GEMINI_REPORT = {
  kind: "report",
  items: [
    {
      name: "FAKE_Kali",
      value: "6,8",
      unit: "mmol/L",
      refRange: "3,5 - 5,1",
      flag: "H",
      criticalRange: null,
      specimen: "blood",
      confidence: 0.93,
      box: [0.08, 0.41, 0.84, 0.03],
    },
  ],
  conclusion: "FAKE_Conclusion",
};

describe("POST /api/v1/read", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.GEMINI_API_KEY = "FAKE_GEMINI_KEY";
    delete process.env.DISABLE_API;
    delete process.env.ENABLE_CAPTURE;
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL_URL;
    delete process.env.VERCEL_BRANCH_URL;
    generateContentMock.mockReset();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("covers guard errors (405, 400, 403 origin, 413, 503) with no-store header", async () => {
    const res405 = await POST(
      makeRequest("", { "x-forwarded-for": "FAKE_IP_R_405" }, "GET"),
    );
    expect(res405.status).toBe(405);
    expect(await res405.json()).toEqual({
      error: { code: "METHOD_NOT_ALLOWED", retryable: false },
    });
    expectSecurityHeaders(res405);

    const res400Traversal = await POST(
      makeRequest(
        { lang: "vi", sampleId: "../x" },
        { "x-forwarded-for": "FAKE_IP_R_400" },
      ),
    );
    expect(res400Traversal.status).toBe(400);
    expect(await res400Traversal.json()).toEqual({
      error: { code: "BAD_REQUEST", retryable: false },
    });
    expectSecurityHeaders(res400Traversal);

    const res403Origin = await POST(
      makeRequest(
        { lang: "vi", sampleId: "vi-01" },
        {
          Origin: "https://evil.example",
          "x-forwarded-for": "FAKE_IP_R_403O",
        },
      ),
    );
    expect(res403Origin.status).toBe(403);
    expect(await res403Origin.json()).toEqual({
      error: { code: "FORBIDDEN_ORIGIN", retryable: false },
    });
    expectSecurityHeaders(res403Origin);

    const res413 = await POST(
      makeRequest(
        { lang: "vi", sampleId: "vi-01" },
        {
          "Content-Length": String(MAX_BODY_BYTES + 1),
          "x-forwarded-for": "FAKE_IP_R_413",
        },
      ),
    );
    expect(res413.status).toBe(413);
    expect(await res413.json()).toEqual({
      error: { code: "TOO_LARGE", retryable: false },
    });
    expectSecurityHeaders(res413);

    process.env.DISABLE_API = "1";
    const res503 = await POST(
      makeRequest(
        { lang: "vi", sampleId: "vi-01" },
        { "x-forwarded-for": "FAKE_IP_R_503" },
      ),
    );
    expect(res503.status).toBe(503);
    expect(await res503.json()).toEqual({
      error: { code: "DISABLED", retryable: true },
    });
    expectSecurityHeaders(res503);
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("blocks image body with 403 CAPTURE_DISABLED and 0 Gemini calls when ENABLE_CAPTURE=0 or VERCEL_ENV is set", async () => {
    process.env.ENABLE_CAPTURE = "0";
    const res1 = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_CAP_0" },
      ),
    );
    expect(res1.status).toBe(403);
    expect(await res1.json()).toEqual({
      error: { code: "CAPTURE_DISABLED", retryable: false },
    });
    expectSecurityHeaders(res1);

    process.env.ENABLE_CAPTURE = "1";
    process.env.VERCEL_ENV = "preview";
    const res2 = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_CAP_VERCEL" },
      ),
    );
    expect(res2.status).toBe(403);
    expect(await res2.json()).toEqual({
      error: { code: "CAPTURE_DISABLED", retryable: false },
    });
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("returns prerecorded sample with 0 Gemini calls by default", async () => {
    const res = await POST(
      makeRequest(
        { lang: "vi", sampleId: "vi-01" },
        { "x-forwarded-for": "FAKE_IP_SAMPLE_DEF" },
      ),
    );
    expect(res.status).toBe(200);
    expectSecurityHeaders(res);
    const body = await res.json();
    expect(body.kind).toBe("report");
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.recorded).toEqual({ model: expect.any(String), date: expect.any(String) });
    expect(body.liveRemaining).toBe(DAILY_LIVE_CALL_BUDGET);
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("handles image branch validation and all Gemini error mappings", async () => {
    process.env.ENABLE_CAPTURE = "1";

    // 422 IMAGE_TYPE
    const resType = await POST(
      makeRequest(
        {
          lang: "vi",
          image: {
            mime: "image/jpeg",
            base64: makePngBase64(800, 600),
          },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_TYPE" },
      ),
    );
    expect(resType.status).toBe(422);
    expect(await resType.json()).toEqual({
      error: { code: "IMAGE_TYPE", retryable: false },
    });
    expectSecurityHeaders(resType);

    // 422 IMAGE_DIMENSIONS
    const resDims = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(200, 100) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_DIMS" },
      ),
    );
    expect(resDims.status).toBe(422);
    expect(await resDims.json()).toEqual({
      error: { code: "IMAGE_DIMENSIONS", retryable: false },
    });
    expectSecurityHeaders(resDims);
    expect(generateContentMock).not.toHaveBeenCalled();

    // 200 success
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify(VALID_GEMINI_REPORT),
      usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 },
    });
    const resOk = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_OK" },
      ),
    );
    expect(resOk.status).toBe(200);
    expect(await resOk.json()).toEqual(VALID_GEMINI_REPORT);
    expectSecurityHeaders(resOk);

    // 422 NOT_A_REPORT
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({ kind: "not_report", items: [], conclusion: "" }),
    });
    const resNotReport = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_NR" },
      ),
    );
    expect(resNotReport.status).toBe(422);
    expect(await resNotReport.json()).toEqual({
      error: { code: "NOT_A_REPORT", retryable: false },
    });

    // 422 UNREADABLE
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({ kind: "unreadable", items: [], conclusion: "" }),
    });
    const resUnreadable = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_UR" },
      ),
    );
    expect(resUnreadable.status).toBe(422);
    expect(await resUnreadable.json()).toEqual({
      error: { code: "UNREADABLE", retryable: false },
    });

    // 502 UPSTREAM_BAD_OUTPUT (bad JSON / schema mismatch)
    generateContentMock.mockResolvedValueOnce({ text: "{bad json" });
    const resBadJson = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_BAD1" },
      ),
    );
    expect(resBadJson.status).toBe(502);
    expect(await resBadJson.json()).toEqual({
      error: { code: "UPSTREAM_BAD_OUTPUT", retryable: true },
    });

    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        kind: "report",
        items: [],
        conclusion: "x".repeat(4001),
      }),
    });
    const resBadSchema = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_BAD2" },
      ),
    );
    expect(resBadSchema.status).toBe(502);
    expect(await resBadSchema.json()).toEqual({
      error: { code: "UPSTREAM_BAD_OUTPUT", retryable: true },
    });

    // 429 QUOTA_EXHAUSTED on image branch
    generateContentMock.mockRejectedValueOnce({
      status: 429,
      retryAfter: 12,
    });
    const resQuota = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_429" },
      ),
    );
    expect(resQuota.status).toBe(429);
    expect(await resQuota.json()).toEqual({
      error: { code: "QUOTA_EXHAUSTED", retryable: true },
    });
    expect(resQuota.headers.get("Retry-After")).toBe("12");
    expectSecurityHeaders(resQuota);

    // 502 UPSTREAM_ERROR
    generateContentMock.mockRejectedValueOnce({ status: 500 });
    const resUpstream = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_502" },
      ),
    );
    expect(resUpstream.status).toBe(502);
    expect(await resUpstream.json()).toEqual({
      error: { code: "UPSTREAM_ERROR", retryable: true },
    });

    // 504 UPSTREAM_TIMEOUT
    const abortErr = new Error("aborted");
    abortErr.name = "AbortError";
    generateContentMock.mockRejectedValueOnce(abortErr);
    const resTimeout = await POST(
      makeRequest(
        {
          lang: "vi",
          image: { mime: "image/png", base64: makePngBase64(800, 600) },
        },
        { "x-forwarded-for": "FAKE_IP_IMG_504" },
      ),
    );
    expect(resTimeout.status).toBe(504);
    expect(await resTimeout.json()).toEqual({
      error: { code: "UPSTREAM_TIMEOUT", retryable: true },
    });
  });

  it("never leaks FAKE_MARK in stdout, stderr, or console on success, error, or timeout", async () => {
    process.env.ENABLE_CAPTURE = "1";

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

    const markedPng = makePngBase64(800, 600, "FAKE_MARK");

    // 1. Success with FAKE_MARK in image & model output
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        ...VALID_GEMINI_REPORT,
        conclusion: "FAKE_MARK in conclusion",
      }),
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 20 },
    });
    const okRes = await POST(
      makeRequest(
        { lang: "vi", image: { mime: "image/png", base64: markedPng } },
        { "x-forwarded-for": "FAKE_IP_MARK_1" },
      ),
    );
    expect(okRes.status).toBe(200);

    // 2. SDK error containing FAKE_MARK in message
    generateContentMock.mockRejectedValueOnce(
      new Error("upstream failed with FAKE_MARK"),
    );
    const errRes = await POST(
      makeRequest(
        { lang: "vi", image: { mime: "image/png", base64: markedPng } },
        { "x-forwarded-for": "FAKE_IP_MARK_2" },
      ),
    );
    expect(errRes.status).toBe(502);

    // 3. Timeout with FAKE_MARK in error message
    const timeoutErr = new Error("timed out FAKE_MARK");
    timeoutErr.name = "AbortError";
    generateContentMock.mockRejectedValueOnce(timeoutErr);
    const timeoutRes = await POST(
      makeRequest(
        { lang: "vi", image: { mime: "image/png", base64: markedPng } },
        { "x-forwarded-for": "FAKE_IP_MARK_3" },
      ),
    );
    expect(timeoutRes.status).toBe(504);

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

  it("on Preview serves prerecorded only: liveRemaining 0 and live=true makes 0 Gemini calls", async () => {
    process.env.VERCEL_ENV = "preview";
    const res = await POST(
      makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_PREVIEW" }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.liveRemaining).toBe(0);
    expect(body.recorded).toBeDefined();
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("consumes one slot on live=true and falls back to prerecorded on 429 or exhausted budget", async () => {
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify(VALID_GEMINI_REPORT),
      usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 25 },
    });

    const liveOk = await POST(
      makeRequest(
        { lang: "vi", sampleId: "vi-01", live: true },
        { "x-forwarded-for": "FAKE_IP_LIVE_1" },
      ),
    );
    expect(liveOk.status).toBe(200);
    expectSecurityHeaders(liveOk);
    const liveOkBody = await liveOk.json();
    expect(liveOkBody.conclusion).toBe("FAKE_Conclusion");
    expect(liveOkBody.liveRemaining).toBe(DAILY_LIVE_CALL_BUDGET - 1);
    expect(generateContentMock).toHaveBeenCalledTimes(1);

    // Gemini returns 429 -> live branch falls back to prerecorded with liveRemaining: 0
    generateContentMock.mockRejectedValueOnce({ status: "RESOURCE_EXHAUSTED" });
    const liveFallback429 = await POST(
      makeRequest(
        { lang: "vi", sampleId: "vi-01", live: true },
        { "x-forwarded-for": "FAKE_IP_LIVE_2" },
      ),
    );
    expect(liveFallback429.status).toBe(200);
    expectSecurityHeaders(liveFallback429);
    const body429 = await liveFallback429.json();
    expect(body429.recorded).toEqual({ model: expect.any(String), date: expect.any(String) });
    expect(body429.liveRemaining).toBe(0);
    expect(body429.liveExhausted).toBe(true);
    expect(generateContentMock).toHaveBeenCalledTimes(2);

    // Subsequent live calls when budget is exhausted -> 0 Gemini calls, prerecorded
    for (let i = 0; i < DAILY_LIVE_CALL_BUDGET; i += 1) {
      generateContentMock.mockResolvedValueOnce({
        text: JSON.stringify(VALID_GEMINI_REPORT),
      });
      await POST(
        makeRequest(
          { lang: "vi", sampleId: "vi-01", live: true },
          { "x-forwarded-for": `FAKE_IP_DRAIN_${i}` },
        ),
      );
    }

    const callsBeforeExhausted = generateContentMock.mock.calls.length;
    const exhaustedRes = await POST(
      makeRequest(
        { lang: "vi", sampleId: "vi-01", live: true },
        { "x-forwarded-for": "FAKE_IP_LIVE_EXHAUSTED" },
      ),
    );
    expect(exhaustedRes.status).toBe(200);
    const exhaustedBody = await exhaustedRes.json();
    expect(exhaustedBody.recorded).toEqual({ model: expect.any(String), date: expect.any(String) });
    expect(exhaustedBody.liveRemaining).toBe(0);
    expect(exhaustedBody.liveExhausted).toBe(true);
    expect(generateContentMock).toHaveBeenCalledTimes(callsBeforeExhausted);
  });

  it.each([
    ["503 UNAVAILABLE", () => Promise.reject(Object.assign(new Error("FAKE_503"), { status: 503 }))],
    ["502 bad output", () => Promise.resolve({ text: "FAKE_NOT_JSON" })],
  ])("live gặp %s thì trả kết quả ghi sẵn kèm liveUnavailable, không lỗi", async (name, impl) => {
    // Ngày Pacific riêng cho từng ca để ngân sách live (bộ đếm toàn cục) còn lượt.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(name.startsWith("503") ? "2027-02-01T20:00:00Z" : "2027-02-02T20:00:00Z"));
    generateContentMock.mockImplementationOnce(impl as never);
    const res = await POST(
      makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_OVERLOAD" }),
    );
    expect(res.status).toBe(200);
    expectSecurityHeaders(res);
    const body = await res.json();
    expect(body.liveUnavailable).toBe(true);
    expect(body.recorded).toEqual({ model: expect.any(String), date: expect.any(String) });
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.liveExhausted).toBeUndefined();
  });

  it("live gặp 503 một lần thì thử lại 1 lần và trả kết quả live, tốn 2 lượt", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-01T20:00:00Z"));
    const before = generateContentMock.mock.calls.length;
    generateContentMock
      .mockImplementationOnce((() => Promise.reject(Object.assign(new Error("FAKE_503"), { status: 503 }))) as never)
      .mockResolvedValueOnce({ text: JSON.stringify(VALID_GEMINI_REPORT) });
    const res = await POST(
      makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_RETRY_OK" }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.liveUnavailable).toBeUndefined();
    expect(body.recorded).toBeUndefined();
    expect(body.liveRemaining).toBe(DAILY_LIVE_CALL_BUDGET - 2);
    expect(generateContentMock.mock.calls.length - before).toBe(2);
  });

  it("live gặp 503 hai lần thì chỉ gọi 2 lần rồi về ghi sẵn kèm liveUnavailable", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-02T20:00:00Z"));
    const before = generateContentMock.mock.calls.length;
    const fail = (() => Promise.reject(Object.assign(new Error("FAKE_503"), { status: 503 }))) as never;
    generateContentMock.mockImplementationOnce(fail).mockImplementationOnce(fail);
    const res = await POST(
      makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_RETRY_FAIL" }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).liveUnavailable).toBe(true);
    expect(generateContentMock.mock.calls.length - before).toBe(2);
  });

  it("503 muộn (đã dùng 20 s, cộng trần 40 s vượt 55 s) thì không thử lại, về ghi sẵn", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-04T20:00:00Z"));
    const before = generateContentMock.mock.calls.length;
    generateContentMock.mockImplementationOnce(
      (async () => {
        vi.setSystemTime(new Date("2027-03-04T20:00:20Z"));
        throw Object.assign(new Error("FAKE_503"), { status: 503 });
      }) as never,
    );
    const res = await POST(makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_LATE" }));
    expect((await res.json()).liveUnavailable).toBe(true);
    expect(generateContentMock.mock.calls.length - before).toBe(1);
  });

  it("503 sớm (đã dùng 10 s, cộng 40 s vẫn dưới 55 s) thì vẫn thử lại", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-05T20:00:00Z"));
    const before = generateContentMock.mock.calls.length;
    generateContentMock
      .mockImplementationOnce(
        (async () => {
          vi.setSystemTime(new Date("2027-03-05T20:00:10Z"));
          throw Object.assign(new Error("FAKE_503"), { status: 503 });
        }) as never,
      )
      .mockResolvedValueOnce({ text: JSON.stringify(VALID_GEMINI_REPORT) });
    const res = await POST(makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_EARLY" }));
    expect((await res.json()).liveUnavailable).toBeUndefined();
    expect(generateContentMock.mock.calls.length - before).toBe(2);
  });

  it("lỗi không phải 502/503 (quá hạn) thì không thử lại", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-03T20:00:00Z"));
    const before = generateContentMock.mock.calls.length;
    generateContentMock.mockImplementationOnce(
      (async () => {
        throw Object.assign(new Error("FAKE_ABORT"), { name: "AbortError" });
      }) as never,
    );
    await POST(makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_NORETRY" }));
    expect(generateContentMock.mock.calls.length - before).toBe(1);
  });

  it("live quá thời gian chờ thì trả kết quả ghi sẵn kèm liveUnavailable", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-02-03T20:00:00Z"));
    generateContentMock.mockImplementationOnce(
      (async () => {
        throw Object.assign(new Error("FAKE_ABORT"), { name: "AbortError" });
      }) as never,
    );
    const res = await POST(
      makeRequest({ lang: "vi", sampleId: "vi-01", live: true }, { "x-forwarded-for": "FAKE_IP_TIMEOUT" }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).liveUnavailable).toBe(true);
  });
});
