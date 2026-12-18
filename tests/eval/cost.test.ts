import { describe, expect, it } from "vitest";
import {
  GEMINI_FLASH_LITE_PRICE_USD_PER_MILLION,
  summarizeCost,
} from "../../eval/cost";

describe("summarizeCost", () => {
  it("happy: sums 2 read lines and rounds centsPerSheet to 2 decimals", () => {
    const logText = [
      JSON.stringify({ route: "read", tokensIn: 1500, tokensOut: 500 }),
      JSON.stringify({ route: "read", tokensIn: 1630, tokensOut: 512 }),
    ].join("\n");

    const summary = summarizeCost(logText, 2);
    // tokensIn = 3130, tokensOut = 1012
    // USD = (3130 * 0.30 + 1012 * 2.50) / 1e6 = (939 + 2530) / 1e6 = 0.003469
    // centsPerSheet = 0.3469 / 2 = 0.17345 -> 0.17
    expect(summary).toEqual({
      sheets: 2,
      tokensIn: 3130,
      tokensOut: 1012,
      centsPerSheet: 0.17,
      priceUsdPerMillion: {
        in: GEMINI_FLASH_LITE_PRICE_USD_PER_MILLION.in,
        out: GEMINI_FLASH_LITE_PRICE_USD_PER_MILLION.out,
      },
    });
  });

  it("ignores non-read routes, invalid JSON lines, and lines missing numeric tokens", () => {
    const logText = [
      "not-json",
      JSON.stringify({ route: "explain", tokensIn: 9999, tokensOut: 9999 }),
      JSON.stringify({ route: "read", code: "BAD_REQUEST" }),
      JSON.stringify({ route: "read", tokensIn: 1000, tokensOut: 400 }),
    ].join("\n");

    const summary = summarizeCost(logText, 1);
    // (1000 * 0.30 + 400 * 2.50) / 1e6 * 100 = (300 + 1000) / 1e4 = 0.13
    expect(summary).toEqual({
      sheets: 1,
      tokensIn: 1000,
      tokensOut: 400,
      centsPerSheet: 0.13,
      priceUsdPerMillion: { in: 0.3, out: 2.5 },
    });
  });

  it("counts retries across multiple read lines for the same sheet", () => {
    const logText = [
      JSON.stringify({ route: "read", tokensIn: 1000, tokensOut: 100 }),
      JSON.stringify({ route: "read", tokensIn: 1000, tokensOut: 500 }),
    ].join("\n");

    const summary = summarizeCost(logText, 1);
    // (2000 * 0.30 + 600 * 2.50) / 1e6 * 100 = (600 + 1500) / 1e4 = 0.21
    expect(summary?.tokensIn).toBe(2000);
    expect(summary?.tokensOut).toBe(600);
    expect(summary?.centsPerSheet).toBe(0.21);
  });

  it("returns null when sheets is 0 or there are no matching read lines", () => {
    const validLog = JSON.stringify({ route: "read", tokensIn: 1000, tokensOut: 500 });
    expect(summarizeCost(validLog, 0)).toBeNull();
    expect(summarizeCost("invalid\n" + JSON.stringify({ route: "explain", tokensIn: 1, tokensOut: 1 }), 2)).toBeNull();
    expect(summarizeCost("", 2)).toBeNull();
  });
});
