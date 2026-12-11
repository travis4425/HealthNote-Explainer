import { normalizeName, normalizeUnit } from "./normalize";
import { loadThresholds, type ThresholdRow } from "./table";

type ThresholdLookup =
  | { kind: "found"; row: ThresholdRow }
  | { kind: "name_not_in_table" }
  | { kind: "unit_not_in_table"; analyte: string };

let cachedTable: ThresholdRow[] | undefined;

export function lookupThreshold(
  name: string,
  unit: string | null,
  rows: ThresholdRow[] = (cachedTable ??= loadThresholds()),
): ThresholdLookup {
  const normalizedUnit = normalizeUnit(unit);

  for (const candidate of normalizeName(name)) {
    const namedRow = rows.find((row) =>
      row.names.some((alias) => normalizeName(alias).includes(candidate)),
    );
    if (namedRow === undefined) {
      continue;
    }

    const { analyte } = namedRow;
    const row = rows.find(
      (row) =>
        row.analyte === analyte &&
        row.units.some((alias) => normalizeUnit(alias) === normalizedUnit),
    );
    return row === undefined ? { kind: "unit_not_in_table", analyte } : { kind: "found", row };
  }

  return { kind: "name_not_in_table" };
}
