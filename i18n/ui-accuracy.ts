import type { Lang } from "@/lib/types";

export type UiAccuracyText = {
  tableCaption: string;
  colMeasure: string;
  colResult: string;
  colTarget: string;
  targetMet: string;
  timelineTitle: string;
  stepBefore: string;
  stepNow: string;
  showMore: string;
  showLess: string;
  langNav: string;
};

export const UI_ACCURACY: Record<Lang, UiAccuracyText> = {
  vi: {
    tableCaption: "Kết quả đo so với mục tiêu",
    colMeasure: "Chỉ số",
    colResult: "Kết quả",
    colTarget: "Mục tiêu",
    targetMet: "Đạt mục tiêu",
    timelineTitle: "Bộ phiếu mẫu đã bắt được một lỗi",
    stepBefore: "Bước 1: lần đo đầu",
    stepNow: "Bước 2: hiện tại",
    showMore: "Xem thêm giới hạn",
    showLess: "Thu gọn",
    langNav: "Ngôn ngữ",
  },
  en: {
    tableCaption: "Measured results against targets",
    colMeasure: "Measure",
    colResult: "Result",
    colTarget: "Target",
    targetMet: "Target met",
    timelineTitle: "The test set caught a bug",
    stepBefore: "Step 1: first run",
    stepNow: "Step 2: now",
    showMore: "Show more limits",
    showLess: "Show fewer limits",
    langNav: "Language",
  },
  zh: {
    tableCaption: "实测结果与目标对比",
    colMeasure: "指标",
    colResult: "结果",
    colTarget: "目标",
    targetMet: "已达目标",
    timelineTitle: "测试集发现了一个错误",
    stepBefore: "第 1 步：首次测量",
    stepNow: "第 2 步：现在",
    showMore: "显示更多限制",
    showLess: "收起",
    langNav: "语言",
  },
  ja: {
    tableCaption: "測定結果と目標の比較",
    colMeasure: "項目",
    colResult: "結果",
    colTarget: "目標",
    targetMet: "目標達成",
    timelineTitle: "テストセットが不具合を見つけました",
    stepBefore: "ステップ1：最初の測定",
    stepNow: "ステップ2：現在",
    showMore: "その他の制限を表示",
    showLess: "閉じる",
    langNav: "言語",
  },
  es: {
    tableCaption: "Resultados medidos frente a los objetivos",
    colMeasure: "Medida",
    colResult: "Resultado",
    colTarget: "Objetivo",
    targetMet: "Objetivo cumplido",
    timelineTitle: "El conjunto de prueba detectó un error",
    stepBefore: "Paso 1: primera medición",
    stepNow: "Paso 2: ahora",
    showMore: "Ver más límites",
    showLess: "Ver menos límites",
    langNav: "Idioma",
  },
};
