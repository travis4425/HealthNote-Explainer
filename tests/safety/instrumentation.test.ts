import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { register } from "@/instrumentation";
import * as thresholdTable from "@/lib/safety/table";

describe("register", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("loads the real threshold table without throwing", async () => {
    const loadThresholds = vi.spyOn(thresholdTable, "loadThresholds");

    await register();

    expect(loadThresholds).toHaveBeenCalledWith();
  });

  it("throws when loading the threshold table fails", async () => {
    vi.spyOn(thresholdTable, "loadThresholds").mockImplementation(() => {
      throw new Error("FAKE_INVALID_THRESHOLDS");
    });

    await expect(Promise.resolve().then(() => register())).rejects.toThrow();
  });
});
