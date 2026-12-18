import {
  captureAllowed,
  consumeLiveCall,
  exhaustLiveCalls,
  getEnv,
  liveCallsRemaining,
} from "@/lib/server/env";
import { errorResponse } from "@/lib/server/errors";
import { withGuard } from "@/lib/server/guard";
import { parseImageMeta } from "@/lib/server/image-meta";
import { readReportImage } from "@/lib/server/reader";
import { loadSample, type PrerecordedRead } from "@/lib/server/samples";
import { ReadRequestSchema } from "@/lib/types";

export const maxDuration = 60;

function prerecordedResponse(
  prerecorded: PrerecordedRead,
  liveRemaining: number,
  liveExhausted = false,
  liveUnavailable = false,
): Response {
  return Response.json({
    ...prerecorded.data,
    recorded: { model: prerecorded.model, date: prerecorded.recordedAt },
    liveRemaining,
    ...(liveExhausted && { liveExhausted: true }),
    ...(liveUnavailable && { liveUnavailable: true }),
  });
}

export const POST = withGuard(
  { route: "read", usesExternal: true, schema: ReadRequestSchema },
  async ({ data }) => {
    const env = getEnv();

    if ("image" in data) {
      if (!captureAllowed(env)) {
        return errorResponse("CAPTURE_DISABLED");
      }

      const meta = parseImageMeta(data.image.mime, data.image.base64);
      if (!meta.ok) {
        return errorResponse(meta.code);
      }

      const result = await readReportImage({
        lang: data.lang,
        mime: data.image.mime,
        base64: data.image.base64,
      });
      if (!result.ok) {
        return errorResponse(result.code, result.retryAfterSeconds);
      }
      return Response.json(result.data);
    }

    const sample = await loadSample(data.sampleId);
    // ADR 0007: Preview chỉ có kết quả ghi sẵn, không lượt trực tiếp.
    const liveOn = env.VERCEL_ENV === undefined || env.VERCEL_ENV === "production";
    if (!liveOn) {
      return prerecordedResponse(sample.prerecorded, 0);
    }
    if (!data.live) {
      return prerecordedResponse(sample.prerecorded, liveCallsRemaining());
    }

    if (!consumeLiveCall()) {
      return prerecordedResponse(sample.prerecorded, 0, true);
    }

    const readLive = () =>
      readReportImage({ lang: data.lang, mime: sample.mime, base64: sample.pngBase64 });
    let result = await readLive();
    // 502/503 thoáng qua (đo 18/12: 2/10 lượt đầu): thử lại đúng 1 lần, tốn thêm 1 lượt ngân sách, rồi mới về ghi sẵn.
    if (!result.ok && result.code === "UPSTREAM_ERROR" && consumeLiveCall()) {
      result = await readLive();
    }

    if (!result.ok) {
      if (result.code === "QUOTA_EXHAUSTED") {
        exhaustLiveCalls();
        return prerecordedResponse(sample.prerecorded, 0, true);
      }
      // Google quá tải (503), 502 hoặc quá hạn: vẫn có kết quả ghi sẵn, không báo lỗi (ADR 0007).
      if (
        result.code === "UPSTREAM_ERROR" ||
        result.code === "UPSTREAM_TIMEOUT" ||
        result.code === "UPSTREAM_BAD_OUTPUT"
      ) {
        return prerecordedResponse(sample.prerecorded, liveCallsRemaining(), false, true);
      }
      return errorResponse(result.code, result.retryAfterSeconds);
    }

    return Response.json({
      ...result.data,
      liveRemaining: liveCallsRemaining(),
    });
  },
);
