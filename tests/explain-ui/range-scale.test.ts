import { describe, expect, it } from "vitest";
import { rangeScale } from "@/app/_components/range-scale";

describe("rangeScale", () => {
  it("'< 5,2', giá trị 5,8: ranh giới ~72%, giá trị ~80%", () => {
    const s = rangeScale(undefined, 5.2, 5.8);
    expect(s.bandStart).toBe(0);
    expect(s.bandEnd).toBeCloseTo(71.7, 1);
    expect(s.dot).toBeCloseTo(80, 1);
  });
  it("'> 1,0', giá trị 1,3: dải mở về bên phải, tỉ lệ thật", () => {
    const s = rangeScale(1, undefined, 1.3);
    expect(s.bandEnd).toBe(100);
    expect(s.bandStart).toBeCloseTo((1 / 1.625) * 100, 1);
    expect(s.dot).toBeCloseTo((1.3 / 1.625) * 100, 1);
  });
  it("'a – b' giá trị trong khoảng: lề = (b − a) × 0,5, chấm nằm trong dải", () => {
    const s = rangeScale(3.5, 5, 4);
    expect(s.bandStart).toBeCloseTo(25, 1);
    expect(s.bandEnd).toBeCloseTo(75, 1);
    expect(s.dot).toBeCloseTo(41.7, 1);
    expect(s.dot).toBeGreaterThan(s.bandStart);
    expect(s.dot).toBeLessThan(s.bandEnd);
  });
  it("'a – b' giá trị ngoài khoảng: mở rộng để chứa, chấm trong 0..100 và ngoài dải", () => {
    const s = rangeScale(3.5, 5, 9);
    expect(s.dot).toBeLessThanOrEqual(100);
    expect(s.dot).toBeGreaterThan(s.bandEnd);
  });
  it("giá trị bằng ranh giới một phía không chia cho 0", () => {
    const s = rangeScale(undefined, 0, 0);
    expect(Number.isFinite(s.dot)).toBe(true);
  });
  it("giá trị âm không đẩy chấm ra ngoài thanh", () => {
    const s = rangeScale(undefined, -2, -5);
    expect(s.dot).toBeGreaterThanOrEqual(0);
    expect(s.dot).toBeLessThanOrEqual(100);
  });
});
