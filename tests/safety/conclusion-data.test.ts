import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { register } from "@/instrumentation";
import * as conclusionData from "@/lib/safety/conclusion-data";
import type { Lang } from "@/lib/types";

const { loadKeywords, loadCues } = conclusionData;
const languages = ["vi", "en", "zh", "ja", "es"] as const;

describe("loadKeywords with the repository table", () => {
  // Terms are in language order from design section 3.
  const documentedTerms = [
    [
      "K01",
      "ác tính, ung thư, ung thư biểu mô, carcinoma, sarcoma, u lympho, lymphoma, bệnh bạch cầu, lơ xê mi",
      "malignant, malignancy, cancer, carcinoma, sarcoma, lymphoma, leukemia, leukaemia",
      "恶性, 癌, 肉瘤, 淋巴瘤, 白血病",
      "悪性, 癌, がん, ガン, 肉腫, リンパ腫, 白血病",
      "maligno, maligna, malignidad, cáncer, carcinoma, sarcoma, linfoma, leucemia",
    ],
    ["K02", "di căn", "metastasis, metastases, metastatic", "转移", "転移", "metástasis, metastásico, metastásica"],
    [
      "K03",
      "xuất huyết não, xuất huyết nội sọ, chảy máu não, xuất huyết dưới nhện, tụ máu dưới màng cứng, tụ máu ngoài màng cứng",
      "intracranial hemorrhage, intracranial haemorrhage, brain hemorrhage, subarachnoid hemorrhage, subarachnoid haemorrhage, subdural hematoma, subdural haematoma, epidural hematoma, epidural haematoma",
      "颅内出血, 脑出血, 蛛网膜下腔出血, 硬膜下血肿, 硬膜外血肿",
      "頭蓋内出血, 脳出血, くも膜下出血, 硬膜下血腫, 硬膜外血腫",
      "hemorragia intracraneal, hemorragia cerebral, hemorragia subaracnoidea, hematoma subdural, hematoma epidural",
    ],
    ["K04", "tràn khí màng phổi", "pneumothorax", "气胸", "気胸", "neumotórax"],
    ["K05", "bóc tách động mạch chủ, phình tách động mạch chủ", "aortic dissection", "主动脉夹层", "大動脈解離", "disección aórtica, disección de aorta"],
    ["K06", "thuyên tắc phổi, tắc mạch phổi, nhồi máu phổi", "pulmonary embolism, pulmonary embolus", "肺栓塞", "肺塞栓, 肺血栓塞栓", "embolia pulmonar, tromboembolismo pulmonar"],
    ["K07", "thai ngoài tử cung, chửa ngoài tử cung", "ectopic pregnancy", "异位妊娠, 宫外孕", "異所性妊娠, 子宮外妊娠", "embarazo ectópico"],
    ["K08", "xoắn tinh hoàn, xoắn buồng trứng, xoắn phần phụ", "testicular torsion, ovarian torsion, adnexal torsion", "睾丸扭转, 卵巢扭转", "精巣捻転, 卵巣捻転", "torsión testicular, torsión ovárica"],
    ["K09", "hơi tự do, liềm hơi, thủng tạng rỗng", "free air, pneumoperitoneum, perforation", "游离气体, 气腹, 穿孔", "遊離ガス, 気腹, 穿孔", "aire libre, neumoperitoneo, perforación"],
    ["K10", "tắc ruột", "bowel obstruction, intestinal obstruction", "肠梗阻", "腸閉塞, イレウス", "obstrucción intestinal"],
    ["K11", "vỡ phình động mạch, phình động mạch vỡ", "ruptured aneurysm", "动脉瘤破裂", "動脈瘤破裂", "aneurisma roto"],
    ["K12", "nhồi máu cơ tim, nhồi máu não, đột quỵ", "myocardial infarction, cerebral infarction, stroke, stemi", "心肌梗死, 心梗, 脑梗死, 脑梗", "心筋梗塞, 脳梗塞", "infarto, ictus"],
    ["K13", "chèn ép tim", "cardiac tamponade, tamponade", "心包填塞, 心脏压塞", "心タンポナーデ", "taponamiento cardíaco"],
    ["K14", "viêm ruột thừa", "appendicitis", "阑尾炎", "虫垂炎", "apendicitis"],
    ["K15", "giá trị nguy hiểm, giá trị báo động, giá trị tới hạn", "critical value, critical result, panic value", "危急值", "パニック値, 緊急異常値", "valor crítico, valor de pánico"],
  ] as const;
  const documentedExceptions = new Map<string, string[]>([
    ["K01:vi", ["tầm soát ung thư", "sàng lọc ung thư", "chất chỉ điểm ung thư"]],
    ["K01:en", ["cancer screening", "cancer antigen"]],
    ["K01:zh", ["癌胚抗原", "癌抗原"]],
    ["K01:ja", ["がん検診", "がん抗原", "がんば"]],
    ["K01:es", ["detección de cáncer", "cribado de cáncer", "antígeno del cáncer"]],
    ["K12:en", ["stroke volume"]],
  ]);
  const expectedRows = documentedTerms.flatMap(([id, ...terms]) =>
    languages.map((lang, index) => [id, lang, terms[index].split(", ")] as const),
  );

  let rows: { id: string; lang: string; terms: string[]; exceptions: string[]; source: string }[];

  beforeAll(() => {
    rows = loadKeywords();
  });

  it("contains exactly 75 rows", () => {
    expect(rows).toHaveLength(expectedRows.length);
  });

  it.each(expectedRows)("has documented terms and exceptions for %s in %s", (id, lang, terms) => {
    const matches = rows.filter((row) => row.id === id && row.lang === lang);
    expect(matches).toHaveLength(1);

    const [row] = matches;
    expect(terms.some((term) => row.terms.includes(term))).toBe(true);
    expect(row.source.trim()).not.toBe("");
    expect([...row.exceptions].sort()).toEqual([...(documentedExceptions.get(`${id}:${lang}`) ?? [])].sort());
    for (const exception of row.exceptions) {
      expect(row.terms).not.toContain(exception);
    }
  });
});

const FAKE_KEYWORD = {
  id: "K01",
  lang: "en",
  concept: "FAKE_CONCEPT",
  terms: ["FAKE_TERM"],
  exceptions: ["FAKE_EXCEPTION"],
  source: "FAKE_SOURCE",
};

const FAKE_CUE = {
  lang: "en" as Lang,
  negationBefore: [{ text: "FAKE_NEGATION_BEFORE", maxGap: 3 }] as { text: string; maxGap?: number }[],
  negationAfter: ["FAKE_NEGATION_AFTER"],
  unresolvedDouble: ["FAKE_DOUBLE"],
  unresolvedSuspicion: ["FAKE_SUSPICION"],
  affirmative: ["FAKE_AFFIRMATIVE"],
  openers: ["FAKE_OPENER"],
  terminators: ["FAKE_TERMINATOR"],
};

const invalidLists = [
  ["empty phrase", [""]],
  ["blank phrase", [" "]],
  ["leading whitespace", [" FAKE_PHRASE"]],
  ["trailing whitespace", ["FAKE_PHRASE "]],
  ["duplicate phrase", ["FAKE_PHRASE", "FAKE_PHRASE"]],
] as const;

describe("loadKeywords with supplied data", () => {
  it("accepts valid rows with the same keyword ID in different languages", () => {
    const rows = [FAKE_KEYWORD, { ...FAKE_KEYWORD, lang: "vi" }];
    expect(loadKeywords(rows)).toEqual(rows);
  });

  it("rejects an empty table, an invalid ID or language, and duplicate ID-language pairs", () => {
    expect(() => loadKeywords([])).toThrow();
    expect(() => loadKeywords([{ ...FAKE_KEYWORD, id: "K16" }])).toThrow();
    expect(() => loadKeywords([{ ...FAKE_KEYWORD, lang: "FAKE_LANG" }])).toThrow();
    expect(() => loadKeywords([FAKE_KEYWORD, { ...FAKE_KEYWORD, terms: ["FAKE_OTHER_TERM"] }])).toThrow();
  });

  it("rejects missing, blank, or padded metadata and a row with no terms", () => {
    expect(() => loadKeywords([{ ...FAKE_KEYWORD, source: undefined }])).toThrow();
    expect(() => loadKeywords([{ ...FAKE_KEYWORD, terms: [] }])).toThrow();
    for (const value of ["", " ", " FAKE_VALUE", "FAKE_VALUE "]) {
      expect(() => loadKeywords([{ ...FAKE_KEYWORD, concept: value }])).toThrow();
      expect(() => loadKeywords([{ ...FAKE_KEYWORD, source: value }])).toThrow();
    }
  });

  it.each(invalidLists)("rejects a %s in terms or exceptions", (_description, phrases) => {
    expect(() => loadKeywords([{ ...FAKE_KEYWORD, terms: phrases }])).toThrow();
    expect(() => loadKeywords([{ ...FAKE_KEYWORD, exceptions: phrases }])).toThrow();
  });
});

const stringCueFields = [
  "negationAfter", "unresolvedDouble", "unresolvedSuspicion", "affirmative", "openers", "terminators",
] as const;

describe("loadCues with the repository table", () => {
  const boundedCues = [
    ["vi", ["không"]],
    ["en", ["no"]],
    ["zh", ["无", "非"]],
    ["ja", ["非"]],
    ["es", ["no"]],
  ] as const;
  let rows: (typeof FAKE_CUE)[];

  beforeAll(() => {
    rows = loadCues();
  });

  it("contains exactly one row for each of the five supported languages", () => {
    expect(rows.map(({ lang }) => lang).sort()).toEqual([...languages].sort());
  });

  it.each(boundedCues)("has all cue groups and the documented bounded cues for %s", (lang, texts) => {
    const row = rows.find((candidate) => candidate.lang === lang);
    expect(row).toBeDefined();
    expect(row?.negationBefore.length).toBeGreaterThan(0);
    for (const field of stringCueFields) {
      expect(row?.[field].length, `${lang}.${field}`).toBeGreaterThan(0);
    }

    const bounded = row?.negationBefore
      .filter(({ maxGap }) => maxGap !== undefined)
      .sort((a, b) => a.text.localeCompare(b.text));
    const expected = [...texts].sort((a, b) => a.localeCompare(b)).map((text) => ({ text, maxGap: 3 }));
    expect(bounded).toEqual(expected);
  });

  it("contains only 非 with maxGap 3 as a Japanese before cue", () => {
    expect(rows.find(({ lang }) => lang === "ja")?.negationBefore).toEqual([{ text: "非", maxGap: 3 }]);
  });
});

describe("loadCues with supplied data", () => {
  it("accepts a before cue without a gap alongside one with a gap", () => {
    const row = {
      ...FAKE_CUE,
      negationBefore: [...FAKE_CUE.negationBefore, { text: "FAKE_UNBOUNDED" }],
    };
    expect(loadCues([row])).toEqual([row]);
  });

  it("rejects an empty table, unsupported language, and duplicate language", () => {
    expect(() => loadCues([])).toThrow();
    expect(() => loadCues([{ ...FAKE_CUE, lang: "FAKE_LANG" }])).toThrow();
    expect(() => loadCues([FAKE_CUE, { ...FAKE_CUE, openers: ["FAKE_OTHER_OPENER"] }])).toThrow();
  });

  it.each(invalidLists)("rejects a %s in each cue group", (_description, phrases) => {
    for (const field of stringCueFields) {
      expect(() => loadCues([{ ...FAKE_CUE, [field]: phrases }]), field).toThrow();
    }
    const negationBefore = phrases.map((text) => ({ text }));
    expect(() => loadCues([{ ...FAKE_CUE, negationBefore }])).toThrow();
  });
});

describe("register conclusion data", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("loads both repository tables at Node.js startup", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const keywords = vi.spyOn(conclusionData, "loadKeywords");
    const cues = vi.spyOn(conclusionData, "loadCues");

    await register();

    expect(keywords).toHaveBeenCalledWith();
    expect(cues).toHaveBeenCalledWith();
  });
});
