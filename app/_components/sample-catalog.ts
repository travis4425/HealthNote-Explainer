import { SAMPLE_IDS, LangSchema } from "@/lib/types";
import type { Lang } from "@/lib/types";
import { z } from "zod";
import avi_01 from "../../fixtures/vi-01.answer.json";
import avi_02 from "../../fixtures/vi-02.answer.json";
import avi_03 from "../../fixtures/vi-03.answer.json";
import avi_04 from "../../fixtures/vi-04.answer.json";
import avi_05 from "../../fixtures/vi-05.answer.json";
import avi_06 from "../../fixtures/vi-06.answer.json";
import avi_07 from "../../fixtures/vi-07.answer.json";
import avi_08 from "../../fixtures/vi-08.answer.json";
import avi_09 from "../../fixtures/vi-09.answer.json";
import avi_10 from "../../fixtures/vi-10.answer.json";
import avi_11 from "../../fixtures/vi-11.answer.json";
import avi_12 from "../../fixtures/vi-12.answer.json";
import avi_13 from "../../fixtures/vi-13.answer.json";
import avi_14 from "../../fixtures/vi-14.answer.json";
import avi_15 from "../../fixtures/vi-15.answer.json";
import avi_16 from "../../fixtures/vi-16.answer.json";
import avi_17 from "../../fixtures/vi-17.answer.json";
import avi_18 from "../../fixtures/vi-18.answer.json";
import avi_19 from "../../fixtures/vi-19.answer.json";
import aen_06 from "../../fixtures/en-06.answer.json";
import aja_06 from "../../fixtures/ja-06.answer.json";
import aen_01 from "../../fixtures/en-01.answer.json";
import aen_02 from "../../fixtures/en-02.answer.json";
import aen_03 from "../../fixtures/en-03.answer.json";
import aen_04 from "../../fixtures/en-04.answer.json";
import aen_05 from "../../fixtures/en-05.answer.json";
import aja_01 from "../../fixtures/ja-01.answer.json";
import aja_02 from "../../fixtures/ja-02.answer.json";
import aja_03 from "../../fixtures/ja-03.answer.json";
import aja_04 from "../../fixtures/ja-04.answer.json";
import aja_05 from "../../fixtures/ja-05.answer.json";

export type SampleLevel = "normal" | "abnormal" | "critical";
export type SampleEntry = { id: string; lang: Lang; title: string; level: SampleLevel };
const LevelSchema = z.enum(["normal", "abnormal", "critical"]);
type Fixture = { items: { name: string }[]; expectedSafety: string };

const FIXTURES: Record<string, Fixture> = {
  "vi-01": avi_01,
  "vi-02": avi_02,
  "vi-03": avi_03,
  "vi-04": avi_04,
  "vi-05": avi_05,
  "vi-06": avi_06,
  "vi-07": avi_07,
  "vi-08": avi_08,
  "vi-09": avi_09,
  "vi-10": avi_10,
  "vi-11": avi_11,
  "vi-12": avi_12,
  "vi-13": avi_13,
  "vi-14": avi_14,
  "vi-15": avi_15,
  "vi-16": avi_16,
  "vi-17": avi_17,
  "vi-18": avi_18,
  "vi-19": avi_19,
  "en-06": aen_06,
  "ja-06": aja_06,
  "en-01": aen_01,
  "en-02": aen_02,
  "en-03": aen_03,
  "en-04": aen_04,
  "en-05": aen_05,
  "ja-01": aja_01,
  "ja-02": aja_02,
  "ja-03": aja_03,
  "ja-04": aja_04,
  "ja-05": aja_05,
};

// Danh muc phieu mau dung tu fixtures; thieu fixture la loi, khong co gia tri thay the.
export const SAMPLE_CATALOG: Record<string, SampleEntry> = Object.fromEntries(
  SAMPLE_IDS.map((id) => {
    const f = FIXTURES[id];
    if (!f) throw new Error("missing fixture: " + id);
    const lang = LangSchema.parse(id.split("-")[0]);
    return [id, { id, lang, title: f.items.slice(0, 2).map((i) => i.name).join(", "), level: LevelSchema.parse(f.expectedSafety) }];
  }),
);

export const SAMPLE_LIST: SampleEntry[] = SAMPLE_IDS.map((id) => SAMPLE_CATALOG[id]);

export const FILTER_LANGS = ["vi", "en", "ja"] as const;

export function filterSamples(filter: "all" | Lang): SampleEntry[] {
  return filter === "all" ? SAMPLE_LIST : SAMPLE_LIST.filter((s) => s.lang === filter);
}

// Ba the thu nhanh co dinh; vi-03 la phieu tieng Viet doc bang tieng Nhat nen doi ngon ngu app sang `to`.
export const QUICK_PICKS: { id: string; to?: Lang }[] = [{ id: "vi-01" }, { id: "vi-02" }, { id: "vi-03", to: "ja" }];

export function quickPicks(): { entry: SampleEntry; to?: Lang }[] {
  return QUICK_PICKS.map((q) => ({ entry: SAMPLE_CATALOG[q.id], to: q.to }));
}