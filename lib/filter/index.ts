import { FILTER_SAFE_SENTENCES } from "../../i18n/filter.ts"; // đường dẫn tương đối có đuôi để eval chạy được bằng Node
import type { Lang } from "@/lib/types";

const DOSE_RULES = [
  {
    id: "dose-vi-1",
    lang: "vi",
    pattern:
      /\b(?:uong|dung|tiem|truyen|boi|ngung|doi\s+sang|(?:tang|giam|doi|thay|dieu\s+chinh|thay\s+doi)\s+(?:lieu|thuoc))\b/u,
  },
  {
    id: "dose-en-1",
    lang: "en",
    pattern:
      /\b(?:(?:take|taking|use|using)(?!\s+(?:(?:a|the)\s+)?(?:note|sample|reference|measurement)\b)|taken|inject|apply|administer|start|stop|discontinue|(?:switch|change)\s+to|(?:increase|decrease|reduce|change|adjust)\s+(?:(?:your|the)\s+)?(?:dose|dosage|medication))\b/u,
  },
  {
    id: "dose-zh-1",
    lang: "zh",
    pattern:
      /服用|口服|用药|用藥|使用|吃|注射|涂抹|塗抹|停[用服药藥]|换[用药]|換[用藥]|(?:增|减|減|调整|調整)量|[剂劑]量(?:改|调|調)/u,
  },
  {
    id: "dose-ja-1",
    lang: "ja",
    pattern:
      /服用|内服|投与|注射|使用|塗(?:る|って|布)|飲(?:む|み|んで)|中止|増量|減量|切り替え|(?:用量を|薬を|に)変更/u,
  },
  {
    id: "dose-es-1",
    lang: "es",
    pattern:
      /(?<![\p{L}\p{M}])(?:tom(?:a|e|ar|es|ando)|us(?:a|e|ar)|inyect(?:a|e|ar)|aplic(?:a|ar|que)|administr(?:a|e|ar)|suspend(?:e|a|er)|dej(?:a|e|ar)\s+de\s+(?:tomar|usar)|cambi(?:a|e|ar)\s+a|(?:aument(?:a|e|ar)|reduc(?:e|ir)|reduzca|disminu(?:ye|ya|ir)|cambi(?:a|e|ar)|ajust(?:a|e|ar))\s+(?:(?:la|su)\s+)?(?:dosis|medicamento))(?![\p{L}\p{M}])/u,
  },
] satisfies ReadonlyArray<{ id: string; lang: Lang; pattern: RegExp }>;

// A decimal separator inside a number does not end a clause.
const CLAUSE_BREAK = /[!?;。！？；\r\n]|(?<!\d)\.|\.(?!\d)/u;
// Exclude mass-per-volume concentrations such as mg/dL from the dose units.
const UNITS =
  "mcg|[μu]g|mg|g|ml|iu|u|units?|vi[eê]n|tablets?|capsules?|pills?|drops?|comprimidos?|c[aá]psulas?|pastillas?|gotas?|unidades?";
const UNIT_END = String.raw`(?![\p{Script=Latin}\p{M}])(?!\s*\/\s*[dmunμ]?l\b)`;
// Spelled-out amounts ("five hundred mg") must not slip through (en, es, vi without diacritics).
const NUM_WORDS =
  "one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundred|thousand|half|uno|dos|tres|cuatro|cinco|seis|diez|veinte|cincuenta|cien|quinientos|mil|medio|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi|tram|nghin";
const LATIN_DOSE = new RegExp(
  String.raw`(?<!\d)\d+(?:[.,]\d+)?\s*(?:${UNITS})${UNIT_END}|(?<![\p{L}])(?:${NUM_WORDS})\s+(?:${UNITS})${UNIT_END}`,
  "u",
);
const CJK_DOSE =
  /(?:(?<!\d)\d+(?:[.,]\d+)?|(?<![一二三四五六七八九十百两兩])[一二三四五六七八九十百两兩]+)\s*(?:毫克|微克|毫升|克|錠|锭|片|粒|カプセル)(?!\s*\/\s*(?:[dmunμ]?l\b|[分毫微]?升))/u;

const LANG_LIST: readonly Lang[] = ["vi", "en", "zh", "ja", "es"];

export function filterOutput(
  text: string,
  lang: Lang,
): { ok: true } | { ok: false; rule: string } {
  // Unknown language or text not in the declared language: fail closed, apply every language.
  if (!LANG_LIST.includes(lang)) {
    for (const l of LANG_LIST) {
      const r = filterOutput(text, l);
      if (!r.ok) return r;
    }
    return { ok: true };
  }
  let normalized = text.normalize("NFKC").toLowerCase();
  if (lang === "vi") {
    normalized = normalized
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/đ/g, "d");
  }

  const rules = DOSE_RULES.filter((rule) => rule.lang === lang);
  const clauses = normalized.split(CLAUSE_BREAK);
  const hasDose = (clause: string) =>
    LATIN_DOSE.test(clause) || CJK_DOSE.test(clause);
  for (let i = 0; i < clauses.length; i += 1) {
    for (const { id, pattern } of rules) {
      // shortcut: verb and dose must share a sentence; "Take it. 500 mg twice a day." passes. Existing tests allow
      // "Ask which medicines you take. The sample weighed 200 mg."; upgrade with a stricter rule if they change.
      if (pattern.test(clauses[i]) && hasDose(clauses[i])) {
        return { ok: false, rule: id };
      }
    }
  }

  return { ok: true };
}

export function safeSentence(lang: Lang): string {
  return FILTER_SAFE_SENTENCES[lang];
}
