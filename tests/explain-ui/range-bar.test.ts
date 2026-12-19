import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RangeBar } from "@/app/_components/RangeBar";

const bar = (value: string, range: string | null) =>
  renderToStaticMarkup(createElement(RangeBar, { value, range, unit: "mmol/L", tone: "warn", printedLabel: "Printed range", yoursLabel: "Yours" }));
const num = (html: string, attr: string) => Number(new RegExp(`data-${attr}="([\\d.]+)"`).exec(html)![1]);

describe("RangeBar", () => {
  it("m?t ph�a '< 5,2', gi� tr? 5,8: d?i m?, ch?m vu?t d?i, aria c� c? hai s?", () => {
    const h = bar("5,8", "< 5,2");
    expect(h).toContain('role="img"');
    expect(h).toMatch(/aria-label="[^"]*5,2[^"]*5,8/);
    expect(num(h, "band-start")).toBe(0);
    expect(num(h, "dot")).toBeGreaterThan(num(h, "band-end"));
  });
  it("hai ph�a, gi� tr? trong kho?ng: ch?m trong d?i", () => {
    const h = bar("4,0", "3,5 - 5,0");
    expect(num(h, "dot")).toBeGreaterThan(num(h, "band-start"));
    expect(num(h, "dot")).toBeLessThan(num(h, "band-end"));
  });
  it.each([["5,8", "negative"], ["5,8", ""], ["5,8", null], ["abc", "3,5 - 5,0"]])("kh�ng v? thanh: %s / %s", (v, r) => {
    expect(bar(v, r)).toBe("");
  });
});
