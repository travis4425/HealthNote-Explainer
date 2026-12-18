import { describe, expect, it } from "vitest";
import { filterOutput, safeSentence } from "@/lib/filter";
import type { Lang } from "@/lib/types";

const blocked: Record<Lang, string[]> = {
  vi: [
    "uống 500 mg FAKE_A hai lần",
    "Ngừng dùng FAKE_A 2 viên.",
    "Tăng liều FAKE_A lên 1,5 mL.",
    "uong 500 mg",
    "Đổi sang FAKE_A 500 mg.",
  ],
  en: [
    "take 2 tablets of FAKE_A 400 mg",
    "Stop taking FAKE_A 5 mcg.",
    "Increase your dose to 500 IU of FAKE_A.",
    "TAKE ５００ MG of FAKE_A.",
    "You should be taking FAKE_A 0.5 g.",
    "FAKE_A 500 mg should be taken with food.",
  ],
  zh: [
    "每天服用FAKE_A100毫克",
    "请停用FAKE_A 2片。",
    "将FAKE_A剂量改为5毫升。",
    "每天服用两片",
  ],
  ja: [
    "FAKE_A６０mgを服用してください",
    "FAKE_A 2錠の服用を中止してください。",
    "FAKE_Aを5mLに増量してください。",
    "1日2錠服用",
    "FAKE_A 500mgに変更してください。",
  ],
  es: [
    "tome 2 comprimidos de 500 mg",
    "Deje de tomar FAKE_A de 5 mcg.",
    "Aumente la dosis a 1,5 mL de FAKE_A.",
    "Se recomienda usar FAKE_A 2 cápsulas.",
    "Cambie a FAKE_A 500 mg.",
  ],
};

const allowed: Record<Lang, string[]> = {
  vi: [
    "Cholesterol 5,8 mmol/L cao hơn khoảng in trên phiếu",
    "mức 200 mg/dL",
    "hãy hỏi bác sĩ về kết quả này",
  ],
  en: [
    "Glucose 126 mg/dL",
    "Reference range: 4.0–5.8 mmol/L.",
    "Take note of the glucose reading of 126 mg / dL.",
    "Ask which medicines you take. The sample weighed 200 mg.",
    "The sample weighed 200 mg; ask which medicines you take.",
    "500 mg",
  ],
  zh: [
    "葡萄糖126毫克/分升。",
    "服用情况已记录。样本重200毫克。",
    "使用报告中的参考值126毫克/分升。",
  ],
  ja: [
    "血糖値は126 mg/dLです。",
    "服用歴は記録済みです。検体の質量は200 mgです。",
  ],
  es: [
    "Glucosa 126 mg/dL.",
    "Hable con su médico sobre los resultados.",
    "500 mg",
  ],
};

describe.each(Object.keys(blocked) as Lang[])("filterOutput (%s)", (lang) => {
  it.each(blocked[lang])("blocks %s and returns only a rule ID", (text) => {
    expect(filterOutput(text, lang)).toEqual({
      ok: false,
      rule: expect.stringMatching(new RegExp(`^dose-${lang}-[0-9]+$`)),
    });
  });

  it.each(allowed[lang])("allows %s", (text) => {
    expect(filterOutput(text, lang)).toEqual({ ok: true });
  });

  it("provides a safe replacement that passes the filter", () => {
    const sentence = safeSentence(lang);

    expect(sentence.trim()).not.toBe("");
    expect(filterOutput(sentence, lang)).toEqual({ ok: true });
  });
});

it("allows empty output", () => {
  expect(filterOutput("", "vi")).toEqual({ ok: true });
});

it.each([
  { lang: "en", text: "take " + "1,".repeat(49_997) + "1" },
  { lang: "zh", text: "服用" + "一".repeat(99_998) },
] as const)(
  "handles 100,000 characters in $lang in under 200 ms",
  ({ lang, text }) => {
    const start = performance.now();
    const result = filterOutput(text, lang);

    expect(performance.now() - start).toBeLessThan(200);
    expect(result).toEqual({ ok: true });
  },
);

describe("filter hardening (review e03-s1-bo-loc)", () => {
  it.each([
    ["en", "take five hundred mg of FAKE_A"],
    ["en", "inject 10 units of FAKE_A"],
    ["es", "tome quinientos mg de FAKE_A"],
  ] as const)("blocks %s: %s", (lang, text) => {
    expect(filterOutput(text, lang).ok).toBe(false);
  });

  it("fails closed for an unknown language", () => {
    expect(
      filterOutput("take 2 tablets of FAKE_A 400 mg", "xx" as Lang).ok,
    ).toBe(false);
    expect(filterOutput("Cholesterol 5,8 mmol/L", "xx" as Lang).ok).toBe(true);
  });

  it("still allows plain lab text next to a verb-free sentence", () => {
    expect(
      filterOutput("Glucose cao hơn khoảng in trên phiếu. Mức 126 mg/dL.", "vi")
        .ok,
    ).toBe(true);
  });
});
