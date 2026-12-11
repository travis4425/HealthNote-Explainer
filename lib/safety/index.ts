import type { SafetyLevel } from "../types";
import { classifyItem, type SafetyItem } from "./items";

const sessionPriority = { normal: 0, unknown: 1, abnormal: 2, critical: 3 };

export function analyzeSession(input: readonly SafetyItem[]) {
  let sessionLevel: SafetyLevel = "normal";
  const items: { id: string; level: SafetyLevel }[] = [];
  const causes: { type: "item"; itemId: string; basis: "table" | "printed" }[] = [];
  for (const item of input) {
    const result = classifyItem(item);
    items.push({ id: result.id, level: result.level });
    if (result.level === "critical") {
      causes.push({ type: "item", itemId: result.id, basis: result.basis });
    }
    if (sessionPriority[result.level] > sessionPriority[sessionLevel]) sessionLevel = result.level;
  }
  return { sessionLevel, items, causes };
}
