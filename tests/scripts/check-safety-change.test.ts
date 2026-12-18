import { describe, expect, it } from "vitest";
import { checkSafetyChange } from "../../scripts/check-safety-change.mjs";

describe("checkSafetyChange", () => {
  it("fails when only data/thresholds.json changed", () => {
    const result = checkSafetyChange(["data/thresholds.json"]);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("data/thresholds.json");
  });

  it("passes when data/thresholds.json and tests/safety/x.test.ts changed", () => {
    const result = checkSafetyChange([
      "data/thresholds.json",
      "tests/safety/x.test.ts",
    ]);
    expect(result.ok).toBe(true);
  });

  it("passes when only unrelated files changed", () => {
    const result = checkSafetyChange(["app/page.tsx", "README.md"]);
    expect(result.ok).toBe(true);
  });

  it("fails when only lib/safety/items.ts changed", () => {
    const result = checkSafetyChange(["lib/safety/items.ts"]);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("lib/safety/items.ts");
  });

  it("fails when only data/severe-keywords.json or data/cues.json changed", () => {
    expect(checkSafetyChange(["data/severe-keywords.json"]).ok).toBe(false);
    expect(checkSafetyChange(["data/cues.json"]).ok).toBe(false);
  });

  it("passes when only tests/safety/ files changed", () => {
    const result = checkSafetyChange(["tests/safety/table.test.ts"]);
    expect(result.ok).toBe(true);
  });

  it("passes when changedFiles is empty", () => {
    expect(checkSafetyChange([]).ok).toBe(true);
  });
});
