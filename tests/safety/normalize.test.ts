import { describe, expect, it } from "vitest";
import { normalizeName, normalizeUnit } from "@/lib/safety/normalize";

describe("normalizeName", () => {
  it("applies NFKC before lowercasing and removing the trailing colon", () => {
    expect(normalizeName("  Ｈｂ：  ")).toEqual(["hb"]);
  });

  it("collapses whitespace and preserves Vietnamese accents", () => {
    expect(normalizeName("  ĐƯỜNG\t  HUYẾT  ")).toEqual(["đường huyết"]);
  });

  it("tries the name outside parentheses before the name inside", () => {
    expect(normalizeName("Kali (K+)")).toEqual(["kali", "k+"]);
  });
});

describe("normalizeUnit", () => {
  it.each([null, ""])("normalizes %j to an empty unit", (unit) => {
    expect(normalizeUnit(unit)).toBe("");
  });

  it("removes whitespace and lowercases units", () => {
    expect(normalizeUnit(" mmol \t/ L ")).toBe("mmol/l");
  });

  it("treats the micro sign, Greek mu, and ASCII u as equivalent", () => {
    const normalized = normalizeUnit("K/uL");

    expect(normalized).toMatch(/^k\/[µμu]l$/);
    expect(normalizeUnit("K/µL")).toBe(normalized);
    expect(normalizeUnit("K/μL")).toBe(normalized);
  });

  it("normalizes multiplication signs and superscript exponents", () => {
    const normalized = normalizeUnit("x10^9/l");

    expect(normalized).toMatch(/^[×x*]10\^9\/l$/);
    expect(normalizeUnit("×10⁹/L")).toBe(normalized);
    expect(normalizeUnit("*10^9/l")).toBe(normalized);
  });
});
