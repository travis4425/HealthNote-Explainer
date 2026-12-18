import { describe, expect, it } from "vitest";
import { initSession, isLowConfidence, LOW_CONFIDENCE, sessionReducer } from "@/lib/client/session";
import type { Item } from "@/lib/types";

const mk = (id: string, confidence = 0.95): Item => ({
  id,
  pageId: "page-1",
  name: `FAKE_${id}`,
  value: "1",
  unit: "mmol/L",
  refRange: null,
  flag: null,
  criticalRange: null,
  specimen: "blood",
  confidence,
  edited: false,
});

describe("session reducer", () => {
  it("sửa value chỉ đánh dấu edited ở dòng đó; confirm đặt confirmed", () => {
    const s0 = initSession([mk("a"), mk("b")]);
    const s1 = sessionReducer(s0, { type: "editField", id: "a", field: "value", value: "2" });
    expect(s1.items[0]).toMatchObject({ value: "2", edited: true });
    expect(s1.items[1]).toBe(s0.items[1]);
    expect(sessionReducer(s1, { type: "confirm" }).confirmed).toBe(true);
  });

  it("sửa sau confirm thì confirmed=false", () => {
    const s = sessionReducer(initSession([mk("a")]), { type: "confirm" });
    expect(s.confirmed).toBe(true);
    expect(sessionReducer(s, { type: "editField", id: "a", field: "name", value: "x" }).confirmed).toBe(false);
    expect(sessionReducer(s, { type: "addItem" }).confirmed).toBe(false);
    expect(sessionReducer(s, { type: "removeItem", id: "a" }).confirmed).toBe(false);
  });

  it("xóa dòng cuối còn danh sách rỗng và không confirm được", () => {
    const s = sessionReducer(initSession([mk("a")]), { type: "removeItem", id: "a" });
    expect(s.items).toEqual([]);
    expect(sessionReducer(s, { type: "confirm" }).confirmed).toBe(false);
  });

  it("ngưỡng độ tin cậy", () => {
    expect(LOW_CONFIDENCE).toBe(0.8);
    expect(isLowConfidence(mk("a", 0.79))).toBe(true);
    expect(isLowConfidence(mk("a", 0.8))).toBe(false);
  });

  it("id lạ thì giữ nguyên state (cùng tham chiếu)", () => {
    const s = initSession([mk("a")]);
    expect(sessionReducer(s, { type: "editField", id: "zzz", field: "value", value: "9" })).toBe(s);
    expect(sessionReducer(s, { type: "removeItem", id: "zzz" })).toBe(s);
  });

  it("dòng thêm: edited, id duy nhất, confidence 1", () => {
    let s = initSession([mk("added-2")]);
    s = sessionReducer(s, { type: "addItem" });
    s = sessionReducer(s, { type: "addItem" });
    const ids = s.items.map((i) => i.id);
    expect(new Set(ids).size).toBe(3);
    expect(s.items[1]).toMatchObject({ edited: true, confidence: 1 });
  });

  it("ô tùy chọn để trống thành null", () => {
    const s = sessionReducer(initSession([mk("a")]), { type: "editField", id: "a", field: "unit", value: "" });
    expect(s.items[0].unit).toBeNull();
  });
});
