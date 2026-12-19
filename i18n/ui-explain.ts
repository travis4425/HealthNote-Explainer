import type { Lang } from "@/lib/types";

// Chữ riêng cho màn Giải thích kiểu v2. "{n}" được thay bằng số đếm thật.
export type UiExplainText = {
  printed: string;
  seeExplain: string;
  hideExplain: string;
  pillDev: string;
  pillIn: string;
  pillNo: string;
};

export const UI_EXPLAIN: Record<Lang, UiExplainText> = {
  vi: {
    printed: "Khoảng in trên phiếu",
    seeExplain: "Xem giải thích",
    hideExplain: "Ẩn giải thích",
    pillDev: "{n} chỉ số lệch",
    pillIn: "{n} trong khoảng in",
    pillNo: "{n} chưa có nguồn",
  },
  en: {
    printed: "Printed range",
    seeExplain: "See explanation",
    hideExplain: "Hide explanation",
    pillDev: "{n} outside range",
    pillIn: "{n} within range",
    pillNo: "{n} without source",
  },
  zh: {
    printed: "报告上印的范围",
    seeExplain: "查看解释",
    hideExplain: "收起解释",
    pillDev: "{n} 项超出范围",
    pillIn: "{n} 项在范围内",
    pillNo: "{n} 项暂无来源",
  },
  ja: {
    printed: "票に印字された範囲",
    seeExplain: "説明を見る",
    hideExplain: "説明を閉じる",
    pillDev: "範囲外 {n} 件",
    pillIn: "範囲内 {n} 件",
    pillNo: "出典なし {n} 件",
  },
  es: {
    printed: "Rango impreso",
    seeExplain: "Ver explicación",
    hideExplain: "Ocultar explicación",
    pillDev: "{n} fuera del rango",
    pillIn: "{n} dentro del rango",
    pillNo: "{n} sin fuente",
  },
};
