import { afterEach, describe, expect, it, vi } from "vitest";
import { log } from "@/lib/server/log";

describe("log", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes a single JSON line with allowed keys to process.stdout", () => {
    const writeSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);

    log({
      route: "/api/v1/read",
      code: "OK",
      ms: 42,
      model: "FAKE_MODEL_READER",
      tokensIn: 100,
      tokensOut: 25,
      rule: "FAKE_RULE_1",
    });

    expect(writeSpy).toHaveBeenCalledTimes(1);
    const written = String(writeSpy.mock.calls[0]?.[0] ?? "");
    expect(written.endsWith("\n")).toBe(true);
    expect(JSON.parse(written.trim())).toEqual({
      route: "/api/v1/read",
      code: "OK",
      ms: 42,
      model: "FAKE_MODEL_READER",
      tokensIn: 100,
      tokensOut: 25,
      rule: "FAKE_RULE_1",
    });
  });

  it("writes only a LOG_INVALID marker when an unknown key is present", () => {
    const writeSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);

    const entryWithExtraKey = {
      route: "/api/v1/read",
      code: "OK",
      extra: "FAKE_PATIENT_DATA",
    };

    expect(() => log(entryWithExtraKey as never)).not.toThrow();
    expect(writeSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy).toHaveBeenCalledWith('{"code":"LOG_INVALID"}\n');
  });

  it("writes only a LOG_INVALID marker when a string exceeds 64 chars or has disallowed characters", () => {
    const writeSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);

    const tooLong = "FAKE_" + "a".repeat(60);
    expect(() => log({ route: tooLong, code: "OK" })).not.toThrow();
    expect(() =>
      log({ route: "/api/v1/read", code: "FAKE freeform text" }),
    ).not.toThrow();
    expect(writeSpy).toHaveBeenCalledTimes(2);
    for (const call of writeSpy.mock.calls) {
      expect(call[0]).toBe('{"code":"LOG_INVALID"}\n');
    }
  });
});
