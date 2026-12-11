const operators = ["<=", ">=", "<", ">"] as const;
type Operator = (typeof operators)[number];

type ParsedValue =
  | { kind: "qualitative" }
  | { kind: "numbers"; values: number[] }
  | { kind: "bound"; op: Operator; values: number[] };

export type ParsedRange = { low?: number; high?: number; unit?: string };

// Units may start with a scale (10^3/µL) or a slash (/mm³).
const unitStart = String.raw`(?:\p{L}|[%×*/]|10(?=[\^⁰¹²³⁴⁵⁶⁷⁸⁹]))`;
const unitPart = String.raw`[\p{L}\p{N}%^×*·.⁻⁺-]+`;
const unitSuffix = new RegExp(
  String.raw`\s*((?![eE][+-]?\d+$)(?=${unitStart})/?${unitPart}(?:\s*/\s*${unitPart})*)$`,
  "u",
);

function readNumbers(text: string): number[] {
  const decimal = /^(\d+)(?:[.,](\d+))?$/.exec(text);
  if (decimal) {
    const values = [Number(text.replace(",", "."))];
    if (decimal[2]?.length === 3) {
      values.push(Number(decimal[1] + decimal[2]));
    }
    return values.every(Number.isFinite) ? values : [];
  }

  // The backreference keeps every thousands separator identical, even for spaces.
  const grouped = /^\d{1,3}([., \u00a0\u202f])\d{3}(?:\1\d{3})*(?:(?!\1)[.,]\d+)?$/.exec(text);
  if (!grouped) return [];
  const value = Number(text.split(grouped[1]).join("").replace(",", "."));
  return Number.isFinite(value) ? [value] : [];
}

export function parseValue(raw: string): ParsedValue {
  const text = raw.trim().replace(/^≤/, "<=").replace(/^≥/, ">=");
  const op = operators.find((prefix) => text.startsWith(prefix));
  const values = readNumbers(op ? text.slice(op.length).trimStart() : text);
  if (values.length === 0) return { kind: "qualitative" };
  return op ? { kind: "bound", op, values } : { kind: "numbers", values };
}

export function parseRange(raw: string | null): ParsedRange | null {
  if (!raw) return null;
  // "× 10^9/L": bỏ khoảng trắng sau dấu nhân để đơn vị không bị cắt dở và làm rơi ngưỡng in.
  const text = raw.trim().replace(/([×x*])\s+(?=10)/gi, "$1");
  const suffix = unitSuffix.exec(text);
  const limits = suffix ? text.slice(0, suffix.index).trimEnd() : text;
  const unit = suffix ? { unit: suffix[1] } : {};
  const endpoints = limits.split(/[-–~]/);
  if (endpoints.length === 2) {
    const low = readNumbers(endpoints[0].trim());
    const high = readNumbers(endpoints[1].trim());
    if (low.length !== 1 || high.length !== 1 || low[0] > high[0]) return null;
    return { low: low[0], high: high[0], ...unit };
  }

  const bound = parseValue(limits);
  if (bound.kind !== "bound" || bound.values.length !== 1) return null;
  return bound.op.startsWith("<") ? { high: bound.values[0], ...unit } : { low: bound.values[0], ...unit };
}
