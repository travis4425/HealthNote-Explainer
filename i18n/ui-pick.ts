import type { Lang } from "@/lib/types";

export type PickText = {
  quickH: string;
  allH: string; // {n} = so phieu
  filterLabel: string;
  filterAll: string;
  showMore: string;
  selected: string; // {title}
  pairViJa: string;
};

export const UI_PICK: Record<Lang, PickText> = {
  vi: {
    quickH: "Thử nhanh: 3 tình huống",
    allH: "Tất cả {n} phiếu",
    filterLabel: "Lọc theo ngôn ngữ phiếu",
    filterAll: "Tất cả",
    showMore: "Xem thêm",
    selected: "Đã chọn: {title}",
    pairViJa: "Phiếu tiếng Việt → đọc bằng tiếng Nhật",
  },
  en: {
    quickH: "Quick try: 3 situations",
    allH: "All {n} sheets",
    filterLabel: "Filter by sheet language",
    filterAll: "All",
    showMore: "Show more",
    selected: "Selected: {title}",
    pairViJa: "Vietnamese sheet → read in Japanese",
  },
  zh: {
    quickH: "快速试用：3 种情况",
    allH: "全部 {n} 张单据",
    filterLabel: "按单据语言筛选",
    filterAll: "全部",
    showMore: "显示更多",
    selected: "已选择：{title}",
    pairViJa: "越南语单据 → 用日语阅读",
  },
  ja: {
    quickH: "すぐ試す：3つのケース",
    allH: "すべての検査票（{n}件）",
    filterLabel: "検査票の言語で絞り込む",
    filterAll: "すべて",
    showMore: "もっと見る",
    selected: "選択中：{title}",
    pairViJa: "ベトナム語の検査票 → 日本語で読む",
  },
  es: {
    quickH: "Prueba rápida: 3 situaciones",
    allH: "Todas las {n} hojas",
    filterLabel: "Filtrar por idioma de la hoja",
    filterAll: "Todas",
    showMore: "Ver más",
    selected: "Seleccionada: {title}",
    pairViJa: "Hoja en vietnamita → leer en japonés",
  },
};