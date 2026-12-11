import { describe, expect, it } from "vitest";
import { checkRateLimit } from "@/lib/server/rate-limit";

const ONE_HOUR_MS = 60 * 60 * 1000;

describe("checkRateLimit", () => {
  it("allows 40 calls for read and 20 calls for explain per IP per hour, then returns positive integer retryAfterSeconds", () => {
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 40; i += 1) {
      expect(checkRateLimit("read", "FAKE_IP_1", t0)).toEqual({ ok: true });
    }
    const readBlocked = checkRateLimit("read", "FAKE_IP_1", t0 + 1500);
    expect(readBlocked.ok).toBe(false);
    if (!readBlocked.ok) {
      expect(Number.isInteger(readBlocked.retryAfterSeconds)).toBe(true);
      expect(readBlocked.retryAfterSeconds).toBeGreaterThan(0);
      expect(readBlocked.retryAfterSeconds).toBe(3599);
    }

    for (let i = 0; i < 20; i += 1) {
      expect(checkRateLimit("explain", "FAKE_IP_1", t0)).toEqual({ ok: true });
    }
    const explainBlocked = checkRateLimit("explain", "FAKE_IP_1", t0 + 1000);
    expect(explainBlocked.ok).toBe(false);
    if (!explainBlocked.ok) {
      expect(Number.isInteger(explainBlocked.retryAfterSeconds)).toBe(true);
      expect(explainBlocked.retryAfterSeconds).toBe(3599);
    }
  });

  it("resets the fixed window after 1 hour", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 20; i += 1) {
      expect(checkRateLimit("explain", "FAKE_IP_RESET", t0)).toEqual({
        ok: true,
      });
    }
    expect(checkRateLimit("explain", "FAKE_IP_RESET", t0 + ONE_HOUR_MS - 1).ok).toBe(
      false,
    );
    expect(checkRateLimit("explain", "FAKE_IP_RESET", t0 + ONE_HOUR_MS)).toEqual({
      ok: true,
    });
  });

  it("evicts the oldest key by insertion order so the map never exceeds 10,000 keys", () => {
    const t0 = 1_700_000_000_000;
    // Exhaust explain limit for the first inserted key
    for (let i = 0; i < 20; i += 1) {
      expect(checkRateLimit("explain", "FAKE_IP_OLDEST", t0)).toEqual({
        ok: true,
      });
    }
    expect(checkRateLimit("explain", "FAKE_IP_OLDEST", t0).ok).toBe(false);

    // Insert 10,000 more distinct keys, which must evict FAKE_IP_OLDEST
    for (let i = 0; i < 10_000; i += 1) {
      expect(checkRateLimit("explain", `FAKE_IP_FILL_${i}`, t0)).toEqual({
        ok: true,
      });
    }

    // Since FAKE_IP_OLDEST was evicted, it starts fresh with a clean window
    expect(checkRateLimit("explain", "FAKE_IP_OLDEST", t0)).toEqual({
      ok: true,
    });
  });

  it("moves a key whose window just reset to the newest position so it is not evicted first", () => {
    const t0 = 1_800_000_000_000;
    const t1 = t0 + 2 * ONE_HOUR_MS;
    expect(checkRateLimit("explain", "FAKE_IP_REFRESH", t0)).toEqual({ ok: true });
    for (let i = 0; i < 5_000; i += 1) {
      checkRateLimit("explain", `FAKE_IP_A_${i}`, t0);
    }
    // Window expired: the key is reset and must become the newest entry.
    expect(checkRateLimit("explain", "FAKE_IP_REFRESH", t1)).toEqual({ ok: true });
    for (let i = 0; i < 9_999; i += 1) {
      checkRateLimit("explain", `FAKE_IP_B_${i}`, t1);
    }
    // Still tracked: 1 call used at the reset, 19 more are allowed, the 21st is not.
    for (let i = 0; i < 19; i += 1) {
      expect(checkRateLimit("explain", "FAKE_IP_REFRESH", t1)).toEqual({ ok: true });
    }
    expect(checkRateLimit("explain", "FAKE_IP_REFRESH", t1).ok).toBe(false);
  });
});
