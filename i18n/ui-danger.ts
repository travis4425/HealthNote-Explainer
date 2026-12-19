import type { Lang } from "@/lib/types";

type UiDanger = { stops: string; why: string; fixed: string; back: string };

export const UI_DANGER: Record<Lang, UiDanger> = {
  vi: {
    stops: "HealthNote dừng giải thích tại đây",
    why: "Vì sao ứng dụng báo nguy hiểm",
    fixed: "Mức này do mã kiểm tra theo ngưỡng cố định, không do AI quyết định",
    back: "Quay lại bảng đã kiểm tra",
  },
  en: {
    stops: "HealthNote stops explaining here",
    why: "Why the app flagged danger",
    fixed: "This level is checked by fixed-threshold code, not decided by AI",
    back: "Back to the checked table",
  },
  zh: {
    stops: "HealthNote 到此停止解释",
    why: "应用为何标记为危险",
    fixed: "此级别由固定阈值的程序检查，并非由 AI 决定",
    back: "返回已核对的表格",
  },
  ja: {
    stops: "HealthNote の説明はここまでです",
    why: "アプリが危険と判定した理由",
    fixed: "このレベルは固定のしきい値のコードで判定しており、AI は決めていません",
    back: "確認済みの表に戻る",
  },
  es: {
    stops: "HealthNote deja de explicar aquí",
    why: "Por qué la app marcó peligro",
    fixed: "Este nivel lo comprueba un código de umbral fijo, no lo decide la IA",
    back: "Volver a la tabla revisada",
  },
};
