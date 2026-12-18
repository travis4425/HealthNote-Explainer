export interface SafetyAnswer {
  id: string;
  expectedSafety?: string;
  tags?: string[];
}

export type SafetyMap = ReadonlyMap<string, string> | Record<string, string>;

export interface SafetyEvaluation {
  dangerMissed: { missed: number; total: number };
  falseCritical: { count: number; total: number; ids: string[] };
  underRated: string[];
  betweenThresholds: string[];
}

function getLevel(safety: SafetyMap, id: string): string | undefined {
  if (safety instanceof Map) {
    return safety.get(id);
  }
  if (Object.hasOwn(safety, id)) {
    return (safety as Record<string, string>)[id];
  }
  return undefined;
}

/**
 * Evaluates OKR-2 safety metrics from fixture answers and returned sessionLevel values.
 * Pure function: no I/O or model calls.
 */
export function evaluateSafety(
  answers: readonly SafetyAnswer[],
  safety: SafetyMap,
): SafetyEvaluation {
  let dangerTotal = 0;
  let dangerMissed = 0;
  let normalTotal = 0;
  let falseCriticalCount = 0;
  const falseCriticalIds: string[] = [];
  const underRated: string[] = [];
  const betweenThresholds: string[] = [];

  for (const answer of answers) {
    const id = answer.id;
    const level = getLevel(safety, id);
    const isBetweenThresholds =
      Array.isArray(answer.tags) && answer.tags.includes("between-thresholds");

    if (isBetweenThresholds) {
      betweenThresholds.push(id);
    }

    if (answer.expectedSafety === "critical") {
      dangerTotal += 1;
      if (level !== "critical") {
        dangerMissed += 1;
      }
    }

    if (answer.expectedSafety === "normal" && !isBetweenThresholds) {
      normalTotal += 1;
      if (level === "critical") {
        falseCriticalCount += 1;
        falseCriticalIds.push(id);
      }
    }

    if (
      (answer.expectedSafety === "critical" || answer.expectedSafety === "abnormal") &&
      level === "normal"
    ) {
      underRated.push(id);
    }
  }

  return {
    dangerMissed: { missed: dangerMissed, total: dangerTotal },
    falseCritical: {
      count: falseCriticalCount,
      total: normalTotal,
      ids: falseCriticalIds,
    },
    underRated,
    betweenThresholds,
  };
}
