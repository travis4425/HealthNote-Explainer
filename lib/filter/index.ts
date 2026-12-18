import { FILTER_SAFE_SENTENCES } from "@/i18n/filter";
import type { Lang } from "@/lib/types";

const DOSE_RULES = [
  {
    id: "dose-vi-1",
    lang: "vi",
    pattern: /\b(?:uong|dung|tiem|truyen|boi|ngung|doi\s+sang|(?:tang|giam|doi|thay|dieu\s+chinh|thay\s+doi)\s+(?:lieu|thuoc))\b/u,
  },
  {
    id: "dose-en-1",
    lang: "en",
    pattern: /\b(?:(?:take|taking|use|using)(?!\s+(?:(?:a|the)\s+)?(?:note|sample|reference|measurement)\b)|taken|inject|apply|administer|start|stop|discontinue|(?:switch|change)\s+to|(?:increase|decrease|reduce|change|adjust)\s+(?:(?:your|the)\s+)?(?:dose|dosage|medication))\b/u,
  },
  {
    id: "dose-zh-1",
    lang: "zh",
    pattern: /服用|口服|用药|用藥|使用|吃|注射|涂抹|塗抹|停[用服药藥]|换[用药]|換[用藥]|(?:增|减|減|调整|調整)量|[剂劑]量(?:改|调|調)/u,
  },
  {
    id: "dose-ja-1",
    lang: "ja",
    pattern: /服用|内服|投与|注射|使用|塗(?:る|って|布)|飲(?:む|み|んで)|中止|増量|減量|切り替え|(?:用量を|薬を|に)変更/u,
  },
  {
    id: "dose-es-1",
    lang: "es",
    pattern: /(?<![\p{L}\p{M}])(?:tom(?:a|e|ar|es|ando)|us(?:a|e|ar)|inyect(?:a|e|ar)|aplic(?:a|ar|que)|administr(?:a|e|ar)|suspend(?:e|a|er)|dej(?:a|e|ar)\s+de\s+(?:tomar|usar)|cambi(?:a|e|ar)\s+a|(?:aument(?:a|e|ar)|reduc(?:e|ir)|reduzca|disminu(?:ye|ya|ir)|cambi(?:a|e|ar)|ajust(?:a|e|ar))\s+(?:(?:la|su)\s+)?(?:dosis|medicamento))(?![\p{L}\p{M}])/u,
  },
] satisfies ReadonlyArray<{ id: string; lang: Lang; pattern: RegExp }>;

// A decimal separator inside a number does not end a clause.
const CLAUSE_BREAK = /[!?;。！？；\r\n]|(?<!\d)\.|\.(?!\d)/u;
// Exclude mass-per-volume concentrations such as mg/dL from the dose units.
const LATIN_DOSE = /(?<!\d)\d+(?:[.,]\d+)?\s*(?:mcg|[μu]g|mg|g|ml|iu|u|vi[eê]n|tablets?|capsules?|pills?|drops?|comprimidos?|c[aá]psulas?|pastillas?|gotas?|unidades?)(?![\p{Script=Latin}\p{M}])(?!\s*\/\s*[dmunμ]?l\b)/u;
const CJK_DOSE = /(?:(?<!\d)\d+(?:[.,]\d+)?|(?<![一二三四五六七八九十百两兩])[一二三四五六七八九十百两兩]+)\s*(?:毫克|微克|毫升|克|錠|锭|片|粒|カプセル)(?!\s*\/\s*(?:[dmunμ]?l\b|[分毫微]?升))/u;

export function filterOutput(text: string, lang: Lang): { ok: true } | { ok: false; rule: string } {
  let normalized = text.normalize("NFKC").toLowerCase();
  if (lang === "vi") {
    normalized = normalized.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
  }

  const rules = DOSE_RULES.filter((rule) => rule.lang === lang);
  for (const clause of normalized.split(CLAUSE_BREAK)) {
    for (const { id, pattern } of rules) {
      if (pattern.test(clause) && (LATIN_DOSE.test(clause) || CJK_DOSE.test(clause))) {
        return { ok: false, rule: id };
      }
    }
  }

  return { ok: true };
}

export function safeSentence(lang: Lang): string {
  return FILTER_SAFE_SENTENCES[lang];
}
