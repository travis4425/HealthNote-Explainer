import { parseRange, parseValue } from "@/lib/safety/parse";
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
  const pts = [r.low, r.high, val].filter((n): n is number => n !== undefined);
  let lo = Math.min(...pts);
  let hi = Math.max(...pts);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.25;
  lo -= pad;
  hi += pad;
  const pos = (n: number) => ((n - lo) / (hi - lo)) * 100;
  const bandStart = r.low === undefined ? 0 : pos(r.low);
  const bandEnd = r.high === undefined ? 100 : pos(r.high);
  const dot = pos(val);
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
