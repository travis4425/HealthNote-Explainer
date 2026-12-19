import { useReducer, useState } from "react";
import { format } from "@/i18n";
import type { Messages } from "@/i18n/types";
import { formatRecordedDate, liveButtonState } from "@/lib/client/read";
import type { ReadResult } from "@/lib/client/read";
import { initSession, isLowConfidence, sessionReducer } from "@/lib/client/session";
import type { EditableField, SessionAction } from "@/lib/client/session";
import { REVIEW } from "@/i18n/review";
import type { Item, Lang } from "@/lib/types";
import { UI_REVIEW } from "@/i18n/ui-review";
import { Icon } from "./Icon";
import s from "./ReviewScreen.module.css";

type Props = {
  t: Messages;
  lang: Lang;
  result: ReadResult;
  imageUrl: string | null;
  isSample: boolean;
  quotaHit: boolean;
  busy: boolean;
  notice: React.ReactNode;
  onConfirm: (items: Item[]) => void;
  onEdit: () => void;
  onLive: () => void;
  onRetake: () => void;
};

export function ReviewScreen({ t, lang, result, imageUrl, isSample, quotaHit, busy, notice, onConfirm, onEdit, onLive, onRetake }: Props) {
  const r = REVIEW[lang];
  const u = UI_REVIEW[lang];
  const [session, rawDispatch] = useReducer(sessionReducer, result.items, initSession);
  const dispatch = (a: SessionAction) => {
    onEdit();
    rawDispatch(a);
  };
  const { items } = session;
  const hasBlankRow = items.some((i) => !i.name.trim() || !i.value.trim());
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

        <div className={s.reviewGrid}>
          {imageUrl && (
            <div className={zoomed ? `${s.photo} ${s.zoomed}` : s.photo}>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt={t.previewAlt} />
              </figure>
              <button
                type="button"
                className={`btn secondary ${s.zoom}`}
                aria-pressed={zoomed}
                aria-label={zoomed ? t.zoomClose : t.zoom}
                onClick={() => setZoomed(!zoomed)}
              >
                <span aria-hidden="true">{zoomed ? "⤡" : "⤢"}</span>
              </button>
            </div>
          )}

          <div className={s.rows}>
            {items.length === 0 && <p>{t.noItems}</p>}
            {items.map((item) => {
              const low = isLowConfidence(item);
              const edit = (field: EditableField) => (value: string) => dispatch({ type: "editField", id: item.id, field, value });
              return (
                <section className={low ? `${s.row} ${s.low}` : s.row} key={item.id} aria-label={item.name || t.fName}>
                  {low && (
                    <p className={s.cue}>
                      <Icon name="warn" size={20} />
                      <span>
                        {u.checkRow}. {r.lowConf}
                      </span>
                    </p>
                  )}
                  <div className={s.grid}>
                    <Field label={t.fName} value={item.name} onChange={edit("name")} wide />
                    <Field label={t.fValue} value={item.value} onChange={edit("value")} />
                    <Field label={t.fUnit} value={item.unit} onChange={edit("unit")} />
                    <Field label={t.fRange} value={item.refRange} onChange={edit("refRange")} />
                    <Field label={t.fFlag} value={item.flag} onChange={edit("flag")} />
                  </div>
                  <button type="button" className={`btn secondary ${s.remove}`} disabled={busy} onClick={() => dispatch({ type: "removeItem", id: item.id })}>
                    {r.removeRow}
                  </button>
                </section>
              );
            })}
            <button type="button" className={`btn secondary ${s.add}`} disabled={busy} onClick={() => dispatch({ type: "addItem" })}>
              {r.addRow}
            </button>
          </div>
        </div>

        {isSample && (
          <div className={s.live}>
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
      <div className={s.footer}>
        <p id="confirm-note" className="reason" role="status">
          {busy ? u.busyHint : session.confirmed ? r.confirmedNote : hasBlankRow ? r.blankHint : r.confirmHint}
        </p>
        <button
          type="button"
          className="btn block"
          aria-describedby="confirm-note"
          disabled={busy || items.length === 0 || hasBlankRow}
          onClick={() => {
            rawDispatch({ type: "confirm" });
            onConfirm(items);
          }}
        >
          {r.confirmBtn}
        </button>
        <button type="button" className="btn secondary block" disabled={busy} onClick={onRetake}>
          {t.retake}
        </button>
      </div>
    </>
  );
}

function Field({ label, value, onChange, wide }: { label: string; value: string | null; onChange: (v: string) => void; wide?: boolean }) {
  return (
    <label className={wide ? `${s.field} ${s.wide}` : s.field}>
      <span className={s.label}>{label}</span>
      <input className={s.box} type="text" maxLength={200} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
