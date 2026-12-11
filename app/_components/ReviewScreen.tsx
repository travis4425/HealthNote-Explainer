import { useState } from "react";
import { format } from "@/i18n";
import type { Messages } from "@/i18n/types";
import { formatRecordedDate, liveButtonState } from "@/lib/client/read";
import type { ReadResult } from "@/lib/client/read";
import type { Lang } from "@/lib/types";

type Props = {
  t: Messages;
  lang: Lang;
  result: ReadResult;
  imageUrl: string | null;
  isSample: boolean;
  quotaHit: boolean;
  busy: boolean;
  notice: React.ReactNode;
  onLive: () => void;
  onRetake: () => void;
};

export function ReviewScreen({ t, lang, result, imageUrl, isSample, quotaHit, busy, notice, onLive, onRetake }: Props) {
  const [zoomed, setZoomed] = useState(false);
  const live = liveButtonState({ liveRemaining: result.liveRemaining, quotaHit, busy });

  return (
    <>
      <main className="screen">
        <h1>{t.revH}</h1>
        <p>{t.revP}</p>
        {result.prerecorded && (
          <p className="notice info" role="status">
            {result.model && result.recordedAt
              ? format(t.prerecorded, { model: result.model, date: formatRecordedDate(result.recordedAt, lang) })
              : t.prerecordedNoMeta}
          </p>
        )}
        {result.liveUnavailable && (
          <p className="notice warn" role="status">
            {t.liveOverloaded}
          </p>
        )}
        {notice}

        <div className="review">
          {imageUrl && (
            <div className={zoomed ? "photo zoomed" : "photo"}>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt={t.previewAlt} />
              </figure>
              <button
                type="button"
                className="btn secondary zoom"
                aria-pressed={zoomed}
                aria-label={zoomed ? t.zoomClose : t.zoom}
                onClick={() => setZoomed(!zoomed)}
              >
                <span aria-hidden="true">{zoomed ? "⤡" : "⤢"}</span>
              </button>
            </div>
          )}

          <div>
            {result.items.length === 0 && <p>{t.noItems}</p>}
            {result.items.map((item) => (
              <section className="row" key={item.id} aria-label={item.name}>
                <div className="grid">
                  <Field label={t.fName} value={item.name} wide />
                  <Field label={t.fValue} value={item.value} />
                  <Field label={t.fUnit} value={item.unit} />
                  <Field label={t.fRange} value={item.refRange} />
                  <Field label={t.fFlag} value={item.flag} />
                </div>
              </section>
            ))}
          </div>
        </div>

        {isSample && (
          <div className="btns">
            <button type="button" className="btn secondary block" disabled={live.disabled} aria-describedby="live-note" onClick={onLive}>
              {t.liveBtn}
            </button>
            <p id="live-note" className="reason">
              {live.reason === "off"
                ? t.liveOff
                : result.liveRemaining !== null
                  ? format(t.liveLeft, { n: result.liveRemaining })
                  : ""}
            </p>
          </div>
        )}
      </main>
      <div className="actionbar">
        <button type="button" className="btn secondary block" disabled={busy} onClick={onRetake}>
          {t.retake}
        </button>
      </div>
    </>
  );
}

function Field({ label, value, wide }: { label: string; value: string | null; wide?: boolean }) {
  return (
    <div className={wide ? "field wide" : "field"}>
      <span className="label">{label}</span>
      <div className="box">{value ?? "\u00a0"}</div>
    </div>
  );
}
