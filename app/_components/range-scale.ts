export type Scale = { bandStart: number; bandEnd: number; dot: number }; // phần trăm trên thanh, 0..100

// Thang tỉ lệ thật, không phóng đại độ lệch:
// - một phía ("< X" hoặc "> X"): từ 0 tới max(X, giá trị) × 1,25;
// - hai phía "a – b": lề mỗi bên (b − a) × 0,5, mở rộng thêm nếu giá trị nằm ngoài.
export function rangeScale(low: number | undefined, high: number | undefined, val: number): Scale {
  let lo: number;
  let hi: number;
  if (low !== undefined && high !== undefined) {
    const margin = (high - low) * 0.5;
    lo = Math.min(low - margin, val - margin * 0.2);
    hi = Math.max(high + margin, val + margin * 0.2);
    if (low >= 0 && val >= 0) lo = Math.max(lo, 0);
  } else {
    const edge = (low ?? high) as number;
    lo = 0;
    hi = Math.max(edge, val) * 1.25;
  }
  if (!(hi > lo)) hi = lo + 1;
  const pos = (n: number) => Math.min(100, Math.max(0, ((n - lo) / (hi - lo)) * 100)); // kẹp trong thanh (giá trị âm hiếm gặp)
  return {
    bandStart: low === undefined ? 0 : pos(low),
    bandEnd: high === undefined ? 100 : pos(high),
    dot: pos(val),
  };
}
