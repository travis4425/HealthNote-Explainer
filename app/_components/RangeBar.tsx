import { parseRange, parseValue } from "@/lib/safety/parse";
import { rangeScale } from "./range-scale";
import s from "./ExplainScreen.module.css";

export type RangeBarProps = {
  value: string; // chữ in trên phiếu, vd "5,8"
  unit?: string;
  range: string | null; // khoảng in trên phiếu; không phân tích được thì không vẽ (INV-7)
  tone: "ok" | "warn" | "unknown";
  printedLabel: string;
  yoursLabel: string;
};

// Thanh chỉ vẽ khoảng do phiếu in; không bao giờ tự đặt khoảng bình thường.
export function RangeBar({ value, unit, range, tone, printedLabel, yoursLabel }: RangeBarProps) {
  const r = parseRange(range);
  const v = parseValue(value);
  if (!range || !r || v.kind !== "numbers" || v.values.length !== 1) return null;
  const val = v.values[0];
  const { bandStart, bandEnd, dot } = rangeScale(r.low, r.high, val);
  const valueText = [value, unit].filter(Boolean).join(" ");
  const label = `${printedLabel}: ${range}. ${yoursLabel}: ${valueText}`;
  return (
    <div className={s.bar}>
      <div
        role="img"
        aria-label={label}
        className={s.track}
        data-dot={dot.toFixed(1)}
        data-band-start={bandStart.toFixed(1)}
        data-band-end={bandEnd.toFixed(1)}
      >
        <span className={s.band} style={{ left: `${bandStart}%`, width: `${bandEnd - bandStart}%` }} />
        {r.low !== undefined && <span className={s.tick} style={{ left: `${bandStart}%` }} />}
        {r.high !== undefined && <span className={s.tick} style={{ left: `${bandEnd}%` }} />}
        <span className={`${s.dot} ${s[`dot_${tone}`]}`} style={{ left: `${dot}%` }} />
      </div>
      <p className={s.cap}>{printedLabel}: {range}</p>
      <p className={s.cap}>{yoursLabel}: {valueText}</p>
    </div>
  );
}
