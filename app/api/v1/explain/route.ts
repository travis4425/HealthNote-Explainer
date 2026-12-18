import { buildExplanation } from "@/lib/explain/build";
import { flattenPrewritten, loadSources } from "@/lib/explain/load";
import { filterOutput } from "@/lib/filter";
import { analyzeSession } from "@/lib/safety";
import { analyzeConclusion } from "@/lib/safety/conclusion";
import { withGuard } from "@/lib/server/guard";
import { ExplainRequestSchema } from "@/lib/types";

export const maxDuration = 60;

export const POST = withGuard(
  { route: "explain", usesExternal: false, schema: ExplainRequestSchema },
  ({ data }) => {
    const result = analyzeSession(data.items);
    // Mệnh đề nặng trong Kết luận chữ của mọi trang cũng làm Phiên "nguy hiểm" (AD-5 bước 5).
    const analyzedConclusions = data.conclusions.map(({ pageId, text }) => ({
      pageId,
      ...analyzeConclusion(text),
    }));
    const clauseCauses = analyzedConclusions.flatMap(({ pageId, causes }) =>
      causes.map((cause) => ({ type: "clause" as const, pageId, ...cause })),
    );
    if (result.sessionLevel === "critical" || clauseCauses.length > 0) {
      return Response.json({
        sessionLevel: "critical",
        items: result.items,
        causes: [...result.causes, ...clauseCauses],
      });
    }

    const sources = loadSources();
    const prewritten = data.lang === "vi" ? flattenPrewritten() : [];
    const textOk = (text: string) => filterOutput(text, data.lang).ok;

    const items = result.items.map(({ id, level }, index) => {
      const built = buildExplanation(
        data.items[index],
        level,
        sources,
        prewritten,
        textOk,
      );
      if (!built.explanation) {
        return { id, level, explanation: null, reason: built.reason };
      }
      if (!textOk(built.explanation.phonetic)) {
        return { id, level, explanation: null, reason: "filtered" as const };
      }
      return { id, level, explanation: built.explanation };
    });

    const verbatim = analyzedConclusions.flatMap(
      ({ pageId, verbatim: spans }) =>
        spans.map(({ start, end }) => ({ pageId, start, end })),
    );

    return Response.json({
      sessionLevel: result.sessionLevel,
      items,
      conclusion:
        data.conclusions.length === 0
          ? null
          : { verbatim, rest: { kind: "fallback" as const } },
    });
  },
);
