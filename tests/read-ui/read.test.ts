import { describe, expect, it, vi } from "vitest";
import { MESSAGES } from "@/i18n";
import { buildReadBody, detectLang, errorKeys, liveButtonState, submitRead } from "@/lib/client/read";
import type { ReadSource } from "@/lib/client/read";

const sample: ReadSource = { kind: "sample", sampleId: "vi-01" };
const base = { lang: "vi" as const, source: sample, live: false, ageOk: true, freeConsent: false, busy: false, pageId: "p1" };

const FAKE_ITEM = {
  name: "FAKE_Kali", value: "6,8", unit: "mmol/L", refRange: "3,5 - 5,1", flag: "H",
  criticalRange: null, specimen: "blood", confidence: 0.93,
};
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe("cổng gửi", () => {
  it("chưa tick 18 tuổi thì không gọi fetch", async () => {
    const fetchImpl = vi.fn();
    const out = await submitRead({ ...base, ageOk: false, fetchImpl });
    expect(out).toEqual({ ok: false, blocked: "age" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("gửi ảnh mà chưa đồng ý bậc miễn phí thì không gọi fetch; đồng ý rồi mới gọi", async () => {
    const fetchImpl = vi.fn(() => json({ items: [] }));
    const image: ReadSource = { kind: "image", mime: "image/jpeg", base64: "AAAA" };
    expect(await submitRead({ ...base, source: image, fetchImpl })).toEqual({ ok: false, blocked: "consent" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect((await submitRead({ ...base, source: image, freeConsent: true, fetchImpl })).ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("đang chờ hoặc chưa chọn nguồn thì không gọi fetch", async () => {
    const fetchImpl = vi.fn();
    await submitRead({ ...base, busy: true, fetchImpl });
    await submitRead({ ...base, source: null, fetchImpl });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("dựng request", () => {
  it("chế độ demo gửi sampleId, không có image", async () => {
    const fetchImpl = vi.fn((...args: [string, RequestInit]) => (args.length ? json({ items: [] }) : json({ items: [] })));
    await submitRead({ ...base, fetchImpl: fetchImpl as unknown as typeof fetch });
    const body = JSON.parse(fetchImpl.mock.calls[0][1].body as string);
    expect(body).toEqual({ lang: "vi", sampleId: "vi-01" });
    expect("image" in body).toBe(false);
  });

  it("live: true chỉ khi bấm đọc lại trực tiếp; ảnh thì không có sampleId", () => {
    expect(buildReadBody("en", sample, true)).toEqual({ lang: "en", sampleId: "vi-01", live: true });
    const body = buildReadBody("en", { kind: "image", mime: "image/jpeg", base64: "AAAA" }, false);
    expect(body).toEqual({ lang: "en", image: { mime: "image/jpeg", base64: "AAAA" } });
  });

  it("ngôn ngữ mặc định theo navigator.language", () => {
    expect(detectLang("ja-JP")).toBe("ja");
    expect(detectLang("es-MX")).toBe("es");
    expect(detectLang("fr-FR")).toBe("vi");
    expect(detectLang(undefined)).toBe("vi");
  });
});

describe("nút đọc lại trực tiếp", () => {
  it("liveRemaining 0 hoặc đã gặp 429 thì tắt; còn lượt thì bật; đang chờ thì khoá", () => {
    expect(liveButtonState({ liveRemaining: 0, quotaHit: false, busy: false })).toEqual({ disabled: true, reason: "off" });
    expect(liveButtonState({ liveRemaining: 5, quotaHit: true, busy: false }).disabled).toBe(true);
    expect(liveButtonState({ liveRemaining: 5, quotaHit: false, busy: false })).toEqual({ disabled: false, reason: "none" });
    expect(liveButtonState({ liveRemaining: null, quotaHit: false, busy: true }).disabled).toBe(true);
  });
});

describe("kết quả và lỗi", () => {
  it("giữ nguyên chữ phiếu, gắn id, pageId, edited:false, đọc nhãn ghi sẵn", async () => {
    const fetchImpl = (() =>
      json({ items: [FAKE_ITEM, FAKE_ITEM], recorded: { model: "FAKE_model", date: "2026-12-01" }, liveRemaining: 4 })) as unknown as typeof fetch;
    const out = await submitRead({ ...base, fetchImpl });
    if (!out.ok || !("result" in out)) throw new Error("expected ok");
    const r = out.result;
    expect(r.items[0]).toMatchObject({ value: "6,8", unit: "mmol/L", refRange: "3,5 - 5,1", pageId: "p1", edited: false });
    expect(r.items[0].id).not.toBe(r.items[1].id);
    expect([r.prerecorded, r.model, r.recordedAt, r.liveRemaining]).toEqual([true, "FAKE_model", "2026-12-01", 4]);
  });


  it("QUOTA_EXHAUSTED (429) ra đúng thông báo giới hạn demo miễn phí, không tự thử lại", async () => {
    const fetchImpl = vi.fn(() => json({ error: { code: "QUOTA_EXHAUSTED", retryable: false } }, 429));
    const out = await submitRead({ ...base, live: true, fetchImpl });
    expect(out).toEqual({ ok: false, kind: "QUOTA_EXHAUSTED" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(errorKeys("QUOTA_EXHAUSTED")).toEqual({ title: "errQuotaT", desc: "errQuotaD" });
    expect(MESSAGES.vi.errQuotaD).toContain("demo miễn phí");
    expect(MESSAGES.vi.errQuotaD).toContain("thử lại sau");
    expect(MESSAGES.en.errQuotaD).toContain("free demo");
  });

  it("lỗi mạng, thân sai khuôn: báo lỗi chung", async () => {
    expect(await submitRead({ ...base, fetchImpl: (() => Promise.reject(new Error("x"))) as unknown as typeof fetch })).toEqual({ ok: false, kind: "NETWORK" });
    const bad = await submitRead({ ...base, fetchImpl: (() => json({ nope: 1 })) as unknown as typeof fetch });
    expect(bad).toEqual({ ok: false, kind: "UPSTREAM_BAD_OUTPUT" });
  });

  it("quá thời gian chờ thì huỷ bằng AbortController và báo TIMEOUT", async () => {
    let aborted = false;
    const fetchImpl = ((_u: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => {
          aborted = true;
          reject(new DOMException("aborted", "AbortError"));
        });
      })) as unknown as typeof fetch;
    const out = await submitRead({ ...base, fetchImpl, timeoutMs: 20 });
    expect(out).toEqual({ ok: false, kind: "TIMEOUT" });
    expect(aborted).toBe(true);
  });
});
