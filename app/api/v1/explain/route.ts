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
    const clauseCauses = data.conclusions.flatMap(({ pageId, text }) =>
      analyzeConclusion(text).causes.map((cause) => ({ type: "clause" as const, pageId, ...cause })),
    );
    if (result.sessionLevel === "critical" || clauseCauses.length > 0) {
      return Response.json({
        sessionLevel: "critical",
        items: result.items,
        causes: [...result.causes, ...clauseCauses],
      });
    }
    return Response.json({
      sessionLevel: result.sessionLevel,
      items: result.items,
    });
  },
);
