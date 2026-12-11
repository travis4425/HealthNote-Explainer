import { loadKeywords, loadCues, type KeywordRow, type CueRow } from "./conclusion-data";

type Span = { start: number; end: number };
type KeywordId = KeywordRow["id"];
type Hit<T> = Span & { value: T };
type Pattern<T> = { regex: RegExp; value: T };
type Cue = {
  kind: "negationBefore" | "negationAfter" | "unresolvedDouble" | "unresolvedSuspicion" | "unchanged";
  maxGap?: number;
  countCharacters?: boolean;
};

const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const graphemes = new Intl.Segmenter("und", { granularity: "grapheme" });

function fold(text: string) {
  return text.normalize("NFKC").toLowerCase().normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1").replace(/đ/g, "d").normalize("NFC");
}

function normalizeWithOffsets(original: string) {
  let text = "";
  const starts: number[] = [];
  const ends: number[] = [];
  for (const { segment, index } of graphemes.segment(original)) {
    const folded = fold(segment);
    text += folded;
    // Every UTF-16 unit in an expansion points back to the entire original grapheme.
    for (let unit = 0; unit < folded.length; unit++) {
      starts.push(index);
      ends.push(index + segment.length);
    }
  }
  return { text, starts, ends };
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const blank = "[^\\S\\r\\n\\u2028\\u2029]+";

// gap: cho chen tối đa 2 từ (chữ Hán, kana: 2 ký tự) giữa các phần của cụm, vd "cannot be reliably excluded".
function phraseSource(phrase: string, gap = false) {
  const text = fold(phrase);
  const isCjk = cjk.test(text);
  let literal: string;
  if (gap && isCjk) {
    literal = Array.from(text).map(escapeRegex).join("[\\p{L}\\p{N}]{0,2}");
  } else if (gap) {
    literal = text.split(/ +/).map(escapeRegex).join("(?:" + blank + "[^\\s.,;!?。、，]+){0,2}" + blank);
  } else {
    literal = escapeRegex(text).replace(/ /g, blank);
  }
  return isCjk ? literal : "(?<![\\p{L}\\p{N}])" + literal + "(?![\\p{L}\\p{N}])";
}

function pattern<T>(phrase: string, value: T, gap = false): Pattern<T> {
  return { regex: new RegExp(phraseSource(phrase, gap), "gu"), value };
}

function cached<T extends object, R>(compile: (rows?: T) => R) {
  const defaults = compile();
  const cache = new WeakMap<T, R>();
  return (rows?: T) => {
    if (rows === undefined) return defaults;
    const existing = cache.get(rows);
    if (existing !== undefined) return existing;
    const result = compile(rows);
    cache.set(rows, result);
    return result;
  };
}

const keywordPatterns = cached((table?: readonly KeywordRow[]) => {
  const rows = loadKeywords(table);
  return {
    terms: rows.flatMap(({ id, terms }) => terms.map((term) => pattern(term, id))),
    exceptions: rows.flatMap(({ id, exceptions }) => exceptions.map((term) => pattern(term, id))),
  };
});

const cuePatterns = cached((table?: readonly CueRow[]) => {
  const rows = loadCues(table);
  const cues: Pattern<Cue>[] = [];
  const blockers: Pattern<"affirmative" | "openers">[] = [];
  for (const row of rows) {
    for (const { text, maxGap } of row.negationBefore) {
      cues.push(pattern(text, { kind: "negationBefore", maxGap, countCharacters: cjk.test(text) }));
    }
    for (const kind of ["negationAfter", "unresolvedDouble", "unresolvedSuspicion", "unchanged"] as const) {
      for (const phrase of row[kind] ?? []) cues.push(pattern(phrase, { kind }, kind === "unresolvedDouble"));
    }
    for (const kind of ["affirmative", "openers"] as const) {
      for (const phrase of row[kind]) blockers.push(pattern(phrase, kind));
    }
  }
  const terminators = rows.flatMap((row) => row.terminators).sort((a, b) => b.length - a.length);
  const separators = ["\\.(?=[\\s\\p{L}\"'“”‘’«»「『(\\[]|$)|[;!?。\\r\\n\\u0085\\u2028\\u2029\\v\\f]", ...terminators.map((phrase) => phraseSource(phrase)), "$"];
  return { cues, blockers, separators: new RegExp(separators.join("|"), "gu") };
});

function matches<T>(text: string, patterns: Pattern<T>[]): Hit<T>[] {
  const hits: Hit<T>[] = [];
  for (const { regex, value } of patterns) {
    let match;
    while ((match = regex.exec(text)) !== null) {
      hits.push({ start: match.index, end: regex.lastIndex, value });
    }
  }
  return hits;
}

function overlaps(a: Span, b: Span) {
  return a.start < b.end && b.start < a.end;
}

function longestMatches<T>(hits: Hit<T>[], textLength: number) {
  if (hits.length < 2) return hits;
  hits.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const kept: Hit<T>[] = [];
  const occupied = new Uint8Array(textLength);
  for (const hit of hits) {
    // Identical spans can carry different keyword IDs in a multilingual table.
    const previous = kept.at(-1);
    if (hit.start !== previous?.start || hit.end !== previous.end) {
      if (occupied.subarray(hit.start, hit.end).includes(1)) continue;
      occupied.fill(1, hit.start, hit.end);
    }
    kept.push(hit);
  }
  return kept.sort((a, b) => a.start - b.start);
}

function negationScopes(text: string, cues: Hit<Cue>[], blockers: Hit<"affirmative" | "openers">[]) {
  const beforeStops: number[] = [];
  const afterStops: number[] = [];
  const openerStarts = new Set(cues.filter(({ value }) =>
    value.kind === "unresolvedDouble" || value.kind === "unresolvedSuspicion",
  ).map(({ start }) => start));
  for (const blocker of blockers) {
    if (cues.some((cue) => overlaps(blocker, cue))) continue;
    if (blocker.value === "openers") {
      openerStarts.add(blocker.start);
    } else {
      beforeStops.push(blocker.start);
      afterStops.push(blocker.end);
    }
  }
  for (const comma of text.matchAll(/[,、]\s*/gu)) {
    afterStops.push(comma.index + 1);
    if (openerStarts.has(comma.index + comma[0].length)) beforeStops.push(comma.index);
  }
  beforeStops.sort((a, b) => a - b);
  afterStops.sort((a, b) => b - a);

  const scopes: Hit<Cue>[] = [];
  for (const { start, end, value } of cues) {
    if (value.kind === "negationBefore") {
      scopes.push({ start: end, end: beforeStops.find((stop) => stop >= end) ?? text.length, value });
    } else if (value.kind === "negationAfter") {
      scopes.push({ start: afterStops.find((stop) => stop <= start) ?? 0, end: start, value });
    }
  }
  return scopes;
}

function contains(outer: Span, inner: Span) {
  return outer.start <= inner.start && inner.end <= outer.end;
}

function analyzeClause(text: string, keywords: ReturnType<typeof keywordPatterns>, cues: ReturnType<typeof cuePatterns>) {
  const terms = longestMatches(matches(text, keywords.terms), text.length);
  const ids = new Set<KeywordId>();
  let verbatim = false;
  if (!terms.length) return { ids, verbatim };

  const exceptions = matches(text, keywords.exceptions);
  const signals = longestMatches(matches(text, cues.cues), text.length);
  const scopes = negationScopes(text, signals, matches(text, cues.blockers));
  function negated(target: Span) {
    return scopes.some((scope) => {
      if (!contains(scope, target)) return false;
      const { maxGap, countCharacters } = scope.value;
      if (maxGap === undefined) return true;
      const gap = text.slice(scope.start, target.start);
      return countCharacters
        ? Array.from(gap).length <= maxGap * 2
        : (gap.match(/[\p{L}\p{N}]+/gu) ?? []).length <= maxGap;
    });
  }
  const unresolved = signals.some((cue) => cue.value.kind === "unresolvedDouble"
    || (cue.value.kind === "unresolvedSuspicion" && !negated(cue)));
  for (const term of terms) {
    if (exceptions.some((exception) => exception.value === term.value && contains(exception, term))
      || (!unresolved && negated(term))) {
      verbatim = true;
    } else {
      ids.add(term.value);
    }
  }
  return { ids, verbatim };
}

export function analyzeConclusion(
  original: string,
  tables?: { keywords: readonly KeywordRow[]; cues: readonly CueRow[] },
) {
  const keywords = keywordPatterns(tables?.keywords);
  const cues = cuePatterns(tables?.cues);
  const { text, starts, ends } = normalizeWithOffsets(original);
  const causes: (Span & { keywordId: KeywordId })[] = [];
  const verbatim: Span[] = [];
  let from = 0;
  for (const separator of text.matchAll(cues.separators)) {
    const raw = text.slice(from, separator.index);
    const start = from + raw.length - raw.trimStart().length;
    from = separator.index + separator[0].length;
    const clause = raw.trim();
    if (!clause) continue;
    const span = { start: starts[start], end: ends[start + clause.length - 1] };
    const result = analyzeClause(clause, keywords, cues);
    for (const keywordId of [...result.ids].sort()) causes.push({ keywordId, ...span });
    if (result.verbatim) verbatim.push(span);
  }
  return { causes, verbatim };
}
