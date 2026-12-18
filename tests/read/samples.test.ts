import { describe, expect, it } from "vitest";
import { isSampleId, loadSample } from "@/lib/server/samples";
import type { SampleId } from "@/lib/types";

describe("samples", () => {
  it("accepts only fixed vi-01..vi-19 IDs and rejects traversal", () => {
    expect(isSampleId("vi-01")).toBe(true);
    expect(isSampleId("vi-10")).toBe(true);
    expect(isSampleId("en-01")).toBe(true);
    expect(isSampleId("ja-05")).toBe(true);
    expect(isSampleId("xx-01")).toBe(false);
    expect(isSampleId("../x")).toBe(false);
    expect(isSampleId("vi-00")).toBe(false);
    expect(isSampleId("vi-19")).toBe(true);
    expect(isSampleId("vi-20")).toBe(false);
    expect(isSampleId("en-06")).toBe(true);
    expect(isSampleId("ja-06")).toBe(true);
  });

  it("loads vi-01 png and loads the recorded real read (vi-01.read.json)", async () => {
    const sample = await loadSample("vi-01");
    expect(sample.id).toBe("vi-01");
    expect(sample.mime).toBe("image/png");
    expect(sample.pngBase64.length).toBeGreaterThan(100);
    expect(sample.prerecorded.data.kind).toBe("report");
    expect(sample.prerecorded.data.items.length).toBeGreaterThan(0);
    expect(sample.prerecorded.data.items[0]).toMatchObject({
      name: "Cholesterol toàn phần",
      value: "5,8",
      unit: "mmol/L",
      refRange: "< 5,2",
      flag: "H",
      criticalRange: null,
      specimen: "blood",
    });
    expect(sample.prerecorded.model).toBe("gemini-3.5-flash-lite");
    const { confidence } = sample.prerecorded.data.items[0];
    expect(confidence).toBeGreaterThan(0);
    expect(confidence).toBeLessThanOrEqual(1);
  });

  it("throws on invalid sampleId", async () => {
    await expect(loadSample("../x" as SampleId)).rejects.toThrow(
      "INVALID_SAMPLE_ID",
    );
  });
});
