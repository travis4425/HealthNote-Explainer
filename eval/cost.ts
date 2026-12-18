// Source: docs/adr/0002-gemini-model.md (Gemini 3.5 Flash-Lite list price, USD per 1M tokens).
export const GEMINI_FLASH_LITE_PRICE_USD_PER_MILLION = {
  in: 0.3,
  out: 2.5,
} as const;

export interface TokenPrice {
  in: number;
  out: number;
}

export interface CostSummary {
  sheets: number;
  tokensIn: number;
  tokensOut: number;
  centsPerSheet: number;
  priceUsdPerMillion: TokenPrice;
}

/**
 * Summarizes /api/v1/read token usage and list-price cost from newline-delimited JSON server logs.
 * Pure function: no I/O or model calls.
 */
export function summarizeCost(
  logText: string,
  sheets: number,
  price: TokenPrice = GEMINI_FLASH_LITE_PRICE_USD_PER_MILLION,
): CostSummary | null {
  if (!Number.isFinite(sheets) || sheets <= 0) {
    return null;
  }

  let tokensIn = 0;
  let tokensOut = 0;
  let matchedLines = 0;

  for (const rawLine of logText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }

    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      continue;
    }

    const entry = parsed as Record<string, unknown>;
    if (
      entry.route === "read" &&
      typeof entry.tokensIn === "number" &&
      Number.isFinite(entry.tokensIn) &&
      entry.tokensIn >= 0 &&
      typeof entry.tokensOut === "number" &&
      Number.isFinite(entry.tokensOut) &&
      entry.tokensOut >= 0
    ) {
      // Note: thinking tokens may be missing from candidatesTokenCount in Gemini responses.
      tokensIn += entry.tokensIn;
      tokensOut += entry.tokensOut;
      matchedLines += 1;
    }
  }

  if (matchedLines === 0) {
    return null;
  }

  const rawCentsPerSheet =
    (((tokensIn * price.in + tokensOut * price.out) / 1e6) * 100) / sheets;
  const centsPerSheet = Math.round(rawCentsPerSheet * 100) / 100;

  return {
    sheets,
    tokensIn,
    tokensOut,
    centsPerSheet,
    priceUsdPerMillion: { in: price.in, out: price.out },
  };
}
