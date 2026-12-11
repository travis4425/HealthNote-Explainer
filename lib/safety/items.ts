import type { Item, SafetyLevel } from "../types";
import { lookupThreshold } from "./match";
import { normalizeUnit } from "./normalize";
import { parseRange, parseValue, type ParsedRange } from "./parse";

export type SafetyItem = Pick<Item,
  "id" | "name" | "value" | "unit" | "refRange" | "flag" | "criticalRange" | "specimen"
>;

type Basis = "table" | "printed";
type Classification =
  | { id: string; level: "critical"; basis: Basis }
  | { id: string; level: Exclude<SafetyLevel, "critical"> };

// "×10^9/L" và "10^9/L" là cùng một đơn vị; chỉ dùng để so ngưỡng in với đơn vị của Mục.
function bareUnit(unit: string | null): string {
  return normalizeUnit(unit).replace(/^×(?=10)/, "");
}

function rangeInUnit(raw: string | null, unit: string | null): ParsedRange | null {
  const range = parseRange(raw);
  if (range?.unit && bareUnit(range.unit) !== bareUnit(unit)) return null;
  return range;
}

function printedLimits(raw: string | null, unit: string | null): ParsedRange | null {
  const range = rangeInUnit(raw, unit);
  if (!range) return null;
  // A one-sided critical range describes the dangerous side: "≥ 6" sets the high alarm.
  if (range.low === undefined) return { low: range.high };
  if (range.high === undefined) return { high: range.low };
  return range.low < range.high ? range : null;
}

function selectLimits(table: ParsedRange | undefined, printed: ParsedRange | null) {
  const tableLow = table?.low ?? -Infinity;
  const tableHigh = table?.high ?? Infinity;
  const low = Math.max(tableLow, printed?.low ?? -Infinity);
  const high = Math.min(tableHigh, printed?.high ?? Infinity);
  if (low >= high) return { low: tableLow, high: tableHigh };
  return { low, high };
}

export function classifyItem({
  id, name, value, unit, refRange, flag, criticalRange, specimen,
}: SafetyItem): Classification {
  const lookup = lookupThreshold(name, unit);
  const table = lookup.kind === "found" && (specimen === "blood" || specimen === "unknown")
    ? lookup.row : undefined;
  const printed = printedLimits(criticalRange, unit);
  if (!printed && !table && lookup.kind !== "name_not_in_table") return { id, level: "unknown" };
  const { low, high } = selectLimits(table, printed);

  const flagged = /^(?:h|hh|high|↑|cao|l|ll|low|↓|thấp)$/i.test(flag?.trim() ?? "");
  const parsed = parseValue(value);
  if (parsed.kind === "qualitative") return { id, level: flagged ? "abnormal" : "unknown" };

  const reference = rangeInUnit(refRange, unit);
  const strictReference = /^\s*[<>](?!=)/.test(refRange ?? "");
  const op = parsed.kind === "bound" ? parsed.op : undefined;
  let level: SafetyLevel = flagged ? "abnormal" : reference ? "normal" : "unknown";
  for (const reading of parsed.values) {
    const min = op === "<" || op === "<=" ? -Infinity : reading;
    const max = op === ">" || op === ">=" ? Infinity : reading;
    if (max <= low) return { id, level: "critical", basis: low === table?.low ? "table" : "printed" };
    if (min >= high) return { id, level: "critical", basis: high === table?.high ? "table" : "printed" };

    // A possible critical value outranks an abnormal flag or another noncritical reading.
    if (min < low || (min === low && op === ">=") || max > high || (max === high && op === "<=")) {
      level = "unknown";
    } else if (level === "normal" && reference) {
      const outside = min < (reference.low ?? -Infinity) || max > (reference.high ?? Infinity);
      const touchesExcludedEnd = strictReference && (
        (min === reference.low && op !== ">") || (max === reference.high && op !== "<")
      );
      if (outside || touchesExcludedEnd) level = "abnormal";
    }
  }
  return { id, level };
}
