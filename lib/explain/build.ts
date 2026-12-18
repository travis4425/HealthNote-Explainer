import { normalizeName } from "../safety/normalize";
import type { ExplainItem, SafetyLevel } from "../types";
import { computeDirection, type Direction } from "./direction";

export type SourceEntry = {
  sourceId: string;
  analyte: string;
  names: string[];
  url: string;
  attribution: string;
};

export type PrewrittenEntry = {
  sourceId: string;
  direction: Direction;
  whatIs: string;
  questions: string[];
  phonetic: string;
};

export type ExplainReason =
  "unknown_level" | "no_source" | "no_direction" | "filtered";

export type Explanation = {
  direction: Direction;
  whatIs: string;
  questions: string[];
  phonetic: string;
  source: {
    id: string;
    url: string;
    attribution: string;
  };
};

export type BuildExplanationResult =
  { explanation: Explanation } | { explanation: null; reason: ExplainReason };

function findUniqueSource(
  name: string,
  sources: readonly SourceEntry[],
): SourceEntry | null {
  const candidates = normalizeName(name);
  if (candidates.length === 0) return null;

  const matches = sources.filter((source) =>
    source.names.some((alias) =>
      normalizeName(alias).some((normalizedAlias) =>
        candidates.includes(normalizedAlias),
      ),
    ),
  );
  return matches.length === 1 ? matches[0] : null;
}

/** Builds a per-item explanation from prewritten content, source metadata, and an injected output filter. */
export function buildExplanation(
  item: Pick<ExplainItem, "name" | "value" | "unit" | "refRange" | "flag">,
  level: SafetyLevel,
  sources: readonly SourceEntry[],
  prewritten: readonly PrewrittenEntry[],
  filter: (text: string) => boolean,
): BuildExplanationResult {
  if (level === "unknown") {
    return { explanation: null, reason: "unknown_level" };
  }

  const source = findUniqueSource(item.name, sources);
  if (!source) {
    return { explanation: null, reason: "no_source" };
  }

  const direction = computeDirection(item);
  if (!direction) {
    return { explanation: null, reason: "no_direction" };
  }

  const entry = prewritten.find(
    (p) => p.sourceId === source.sourceId && p.direction === direction,
  );
  if (!entry) {
    return { explanation: null, reason: "no_source" };
  }

  const texts = [entry.whatIs, ...entry.questions];
  if (!texts.every((text) => filter(text))) {
    return { explanation: null, reason: "filtered" };
  }

  return {
    explanation: {
      direction,
      whatIs: entry.whatIs,
      questions: entry.questions,
      phonetic: entry.phonetic,
      source: {
        id: source.sourceId,
        url: source.url,
        attribution: source.attribution,
      },
    },
  };
}
