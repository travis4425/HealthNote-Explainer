import type { Lang } from "@/lib/types";

export type UiReview = { checkRow: string; busyHint: string };

export const UI_REVIEW: Record<Lang, UiReview> = {
  vi: { checkRow: "Kiểm tra dòng này", busyHint: "Đang xử lý, vui lòng đợi." },
  en: { checkRow: "Check this row", busyHint: "Working, please wait." },
  zh: { checkRow: "请核对这一行", busyHint: "正在处理，请稍候。" },
  ja: { checkRow: "この行を確認", busyHint: "処理中です。お待ちください。" },
  es: { checkRow: "Revise esta fila", busyHint: "Procesando, espere un momento." },
};
