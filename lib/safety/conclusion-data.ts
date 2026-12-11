import { z } from "zod";
import keywords from "@/data/severe-keywords.json";
import cues from "@/data/cues.json";
import { LangSchema } from "@/lib/types";

const KeywordId = z.enum([
  "K01", "K02", "K03", "K04", "K05", "K06", "K07", "K08",
  "K09", "K10", "K11", "K12", "K13", "K14", "K15",
]);

function unique(values: string[]) {
  return new Set(values).size === values.length;
}

const Phrase = z.string().min(1).refine((text) => text === text.trim(), "Unexpected outer whitespace");
const Phrases = z.array(Phrase).refine(unique, "Duplicate phrase");
const RequiredPhrases = Phrases.min(1);

const Keyword = z.strictObject({
  id: KeywordId,
  concept: Phrase,
  lang: LangSchema,
  terms: RequiredPhrases,
  exceptions: Phrases,
  source: Phrase,
});
const Cue = z.strictObject({
  lang: LangSchema,
  negationBefore: z.array(z.strictObject({
    text: Phrase,
    maxGap: z.number().int().nonnegative().optional(),
  })).min(1).refine((entries) => unique(entries.map(({ text }) => text)), "Duplicate before cue"),
  negationAfter: RequiredPhrases,
  unresolvedDouble: RequiredPhrases,
  unresolvedSuspicion: RequiredPhrases,
  // Cụm "không đổi": thắng Cụm phủ định chồng lên nó (mục 4.6), nên câu vẫn nâng.
  unchanged: Phrases.optional(),
  affirmative: RequiredPhrases,
  openers: RequiredPhrases,
  terminators: RequiredPhrases,
});

export type KeywordRow = z.infer<typeof Keyword>;
export type CueRow = z.infer<typeof Cue>;

const KeywordTable = z.array(Keyword).min(1).refine(
  (rows) => unique(rows.map(({ id, lang }) => `${id}:${lang}`)), "Duplicate keyword and language",
);
const CueTable = z.array(Cue).min(1).refine(
  (rows) => unique(rows.map(({ lang }) => lang)), "Duplicate cue language",
);

// The bundled tables must cover every key. Callers can supply a smaller vocabulary.
const AllKeywords = KeywordTable.length(KeywordId.options.length * LangSchema.options.length);
const AllCues = CueTable.length(LangSchema.options.length);

export function loadKeywords(raw: unknown = keywords): KeywordRow[] {
  return (raw === keywords ? AllKeywords : KeywordTable).parse(raw);
}

export function loadCues(raw: unknown = cues): CueRow[] {
  return (raw === cues ? AllCues : CueTable).parse(raw);
}
