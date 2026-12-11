import { analyzeSession } from "@/lib/safety";
import { withGuard } from "@/lib/server/guard";
import { ExplainRequestSchema } from "@/lib/types";

export const maxDuration = 60;

export const POST = withGuard(
  { route: "explain", usesExternal: false, schema: ExplainRequestSchema },
  ({ data }) => {
    const result = analyzeSession(data.items);
    if (result.sessionLevel === "critical") {
      return Response.json({
        sessionLevel: result.sessionLevel,
        items: result.items,
        causes: result.causes,
      });
    }
    return Response.json({
      sessionLevel: result.sessionLevel,
      items: result.items,
    });
  },
);
