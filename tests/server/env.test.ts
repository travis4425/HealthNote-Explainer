import { describe, expect, it } from "vitest";
import {
  captureAllowed,
  consumeLiveCall,
  DAILY_LIVE_CALL_BUDGET,
  parseEnv,
} from "@/lib/server/env";

describe("parseEnv and captureAllowed", () => {
  it("defaults ENABLE_CAPTURE to 0 and DISABLE_API to false", () => {
    const env = parseEnv({});
    expect(env.ENABLE_CAPTURE).toBe("0");
    expect(env.DISABLE_API).toBe(false);
    expect(env.VERCEL_ENV).toBeUndefined();
    expect(captureAllowed(env)).toBe(false);
  });

  it("normalizes non-1 ENABLE_CAPTURE values to 0", () => {
    expect(parseEnv({ ENABLE_CAPTURE: "" }).ENABLE_CAPTURE).toBe("0");
    expect(parseEnv({ ENABLE_CAPTURE: "true" }).ENABLE_CAPTURE).toBe("0");
    expect(parseEnv({ ENABLE_CAPTURE: "FAKE_1" }).ENABLE_CAPTURE).toBe("0");
  });

  it("parses DISABLE_API as true only when set to 1", () => {
    expect(parseEnv({ DISABLE_API: "1" }).DISABLE_API).toBe(true);
    expect(parseEnv({ DISABLE_API: "0" }).DISABLE_API).toBe(false);
    expect(parseEnv({ DISABLE_API: "true" }).DISABLE_API).toBe(false);
  });

  it("allows capture only when ENABLE_CAPTURE=1 and VERCEL_ENV is unset", () => {
    expect(
      captureAllowed(parseEnv({ ENABLE_CAPTURE: "1" })),
    ).toBe(true);
    expect(
      captureAllowed(parseEnv({ ENABLE_CAPTURE: "1", VERCEL_ENV: "" })),
    ).toBe(true);
    expect(
      captureAllowed(
        parseEnv({ ENABLE_CAPTURE: "1", VERCEL_ENV: "production" }),
      ),
    ).toBe(false);
    expect(
      captureAllowed(
        parseEnv({ ENABLE_CAPTURE: "1", VERCEL_ENV: "preview" }),
      ),
    ).toBe(false);
    expect(
      captureAllowed(
        parseEnv({ ENABLE_CAPTURE: "1", VERCEL_ENV: "development" }),
      ),
    ).toBe(false);
    expect(
      captureAllowed(parseEnv({ ENABLE_CAPTURE: "0" })),
    ).toBe(false);
  });

  it("normalizes empty VERCEL_URL and VERCEL_BRANCH_URL to undefined", () => {
    const empty = parseEnv({ VERCEL_URL: "", VERCEL_BRANCH_URL: "" });
    expect(empty.VERCEL_URL).toBeUndefined();
    expect(empty.VERCEL_BRANCH_URL).toBeUndefined();

    const set = parseEnv({
      VERCEL_URL: "FAKE_app-123.vercel.app",
      VERCEL_BRANCH_URL: "FAKE_app-git-main.vercel.app",
    });
    expect(set.VERCEL_URL).toBe("FAKE_app-123.vercel.app");
    expect(set.VERCEL_BRANCH_URL).toBe("FAKE_app-git-main.vercel.app");
  });
});

describe("consumeLiveCall", () => {
  it("allows 16 calls per UTC day, rejects the 17th, and resets on a new UTC day", () => {
    const day1 = new Date("2026-12-11T10:00:00.000Z");
    for (let i = 0; i < DAILY_LIVE_CALL_BUDGET; i += 1) {
      expect(consumeLiveCall(day1)).toBe(true);
    }
    expect(consumeLiveCall(day1)).toBe(false);
    expect(consumeLiveCall(new Date("2026-12-11T23:59:59.000Z"))).toBe(false);

    const day2 = new Date("2026-12-12T00:00:00.000Z");
    expect(consumeLiveCall(day2)).toBe(true);
  });
});
