import { normalizeUnit } from "../safety/normalize";
import { parseRange, parseValue, type ParsedRange } from "../safety/parse";
import type { Item } from "../types";

export type Direction = "high" | "low" | "in_range";
export type DirectionItem = Pick<Item, "value" | "unit" | "refRange" | "flag">;

const HIGH_FLAG = /^(?:h|hh|high|↑|cao)$/i;
const LOW_FLAG = /^(?:l|ll|low|↓|thấp)$/i;

// "×10^9/L" and "10^9/L" denote the same unit when comparing against the printed range.
function bareUnit(unit: string | null): string {
  return normalizeUnit(unit).replace(/^×(?=10)/, "");
}

function directionFromReading(
  reading: number,
  op: "<=" | ">=" | "<" | ">" | undefined,
  range: ParsedRange,
  strictReference: boolean,
): Direction | null {
  // "<= 5,2" against a strict "< 5,2" could be at or under the limit: do not guess, ask the doctor.
  if (
    strictReference &&
    ((op === "<=" && reading === range.high) ||
      (op === ">=" && reading === range.low))
  ) {
    return null;
  }
  const min = op === "<" || op === "<=" ? -Infinity : reading;
  const max = op === ">" || op === ">=" ? Infinity : reading;

  if (
    range.high !== undefined &&
    (min > range.high || (strictReference && min === range.high && op !== "<"))
  ) {
    return "high";
  }
  if (
    range.low !== undefined &&
    (max < range.low || (strictReference && max === range.low && op !== ">"))
  ) {
    return "low";
  }
  if (min >= (range.low ?? -Infinity) && max <= (range.high ?? Infinity)) {
    return "in_range";
  }
  return null;
}

function directionFromRange(item: DirectionItem): Direction | null {
  const range = parseRange(item.refRange);
  if (!range) return null;
  if (range.unit && bareUnit(range.unit) !== bareUnit(item.unit)) return null;

  const parsed = parseValue(item.value);
  if (parsed.kind === "qualitative") return null;

  const strictReference = /^\s*[<>](?!=)/.test(item.refRange ?? "");
  const op = parsed.kind === "bound" ? parsed.op : undefined;
  const directions = parsed.values.map((reading) =>
    directionFromReading(reading, op, range, strictReference),
  );
  const first = directions[0];
  if (!first || directions.some((d) => d !== first)) return null;
  return first;
}

function directionFromFlag(flag: string | null): Direction | null {
  const trimmed = flag?.normalize("NFKC").trim() ?? "";
  if (HIGH_FLAG.test(trimmed)) return "high";
  if (LOW_FLAG.test(trimmed)) return "low";
  return null;
}

/** Computes 'high' | 'low' | 'in_range' | null from printed refRange (winning over flag) or flag, without unit conversion. */
export function computeDirection(item: DirectionItem): Direction | null {
  return directionFromRange(item) ?? directionFromFlag(item.flag);
}
