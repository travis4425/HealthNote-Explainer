function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().replace(/:$/, "").trimEnd();
}

export function normalizeName(name: string): string[] {
  const normalized = name.normalize("NFKC").toLowerCase();
  const parenthetical: string[] = [];
  const outside = normalized.replace(/\(([^()]*)\)/g, (_match, inside: string) => {
    parenthetical.push(cleanName(inside));
    return " ";
  });

  return [cleanName(outside), ...parenthetical].filter(Boolean);
}

export function normalizeUnit(unit: string | null): string {
  return (unit ?? "")
    // Preserve the exponent marker before NFKC turns superscripts into ordinary digits.
    .replace(/\^?[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (exponent) =>
      "^" + exponent.replace(/^\^/, "").normalize("NFKC"),
    )
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[µμ]/g, "u")
    .replace(/[×x*](?=10)/g, "×");
}
