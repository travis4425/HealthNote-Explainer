import { describe, expect, it } from "vitest";
import { UI_PICK } from "@/i18n/ui-pick";
import { LANGS } from "@/i18n";
import { SAMPLE_IDS } from "@/lib/types";
import { SAMPLE_IDS as CLIENT_IDS } from "@/lib/client/read";
import { SAMPLE_IMAGES } from "@/app/_components/samples";
import { SAMPLE_CATALOG, SAMPLE_LIST, filterSamples, quickPicks } from "@/app/_components/sample-catalog";

describe("ui-pick", () => {
  it("catalog co 31 phieu, dem theo ngon ngu cong lai 31, moi id co anh", () => {
    expect(Object.keys(SAMPLE_CATALOG)).toHaveLength(31);
    expect(CLIENT_IDS).toBe(SAMPLE_IDS);
    const n = (l: "vi" | "en" | "ja") => filterSamples(l).length;
    expect([n("vi"), n("en"), n("ja")]).toEqual([19, 6, 6]);
    for (const id of SAMPLE_IDS) expect(SAMPLE_IMAGES[id]).toBeTruthy();
    for (const e of SAMPLE_LIST) expect(e.title).not.toBe("");
  });

  it("loc ja chi co dong ja; quickPicks du 3 muc", () => {
    expect(filterSamples("ja").every((e) => e.lang === "ja")).toBe(true);
    expect(quickPicks().map((q) => [q.entry.id, q.entry.level, q.to])).toEqual([["vi-01", "abnormal", undefined], ["vi-02", "critical", undefined], ["vi-03", "normal", "ja"]]);
  });

  it("5 ngon ngu co cung khoa va khong rong", () => {
    const keys = Object.keys(UI_PICK.vi).sort();
    for (const l of LANGS) {
      expect(Object.keys(UI_PICK[l]).sort()).toEqual(keys);
      for (const v of Object.values(UI_PICK[l])) expect(v.trim()).not.toBe("");
    }
  });
});