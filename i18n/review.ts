import type { Lang } from "@/lib/types";

type ReviewText = {
  confirmBtn: string;
  confirmHint: string;
  confirmedNote: string;
  lowConf: string;
  addRow: string;
  removeRow: string;
};

export const REVIEW: Record<Lang, ReviewText> = {
  vi: {
    confirmBtn: "Tôi đã dò lại",
    confirmHint: "Hãy so từng dòng với tờ phiếu và sửa chỗ sai trước khi bấm.",
    confirmedNote: "Đã xác nhận bảng này.",
    lowConf: "Máy chưa chắc dòng này. Hãy xem kỹ.",
    addRow: "Thêm dòng",
    removeRow: "Xóa dòng",
  },
  en: {
    confirmBtn: "I have rechecked",
    confirmHint: "Compare each row with your paper and fix any mistakes before pressing.",
    confirmedNote: "This table is confirmed.",
    lowConf: "Not sure about this row. Please look closely.",
    addRow: "Add row",
    removeRow: "Delete row",
  },
  zh: {
    confirmBtn: "我已核对",
    confirmHint: "请逐行对照原单并改正错误后再点击。",
    confirmedNote: "已确认此表。",
    lowConf: "此行不太确定，请仔细看。",
    addRow: "添加一行",
    removeRow: "删除此行",
  },
  ja: {
    confirmBtn: "見直しました",
    confirmHint: "各行を用紙と見比べ、誤りを直してから押してください。",
    confirmedNote: "この表を確認しました。",
    lowConf: "この行は自信がありません。よく見てください。",
    addRow: "行を追加",
    removeRow: "行を削除",
  },
  es: {
    confirmBtn: "Ya lo revisé",
    confirmHint: "Compare cada fila con el papel y corrija errores antes de pulsar.",
    confirmedNote: "Tabla confirmada.",
    lowConf: "No estoy seguro de esta fila. Revísela bien.",
    addRow: "Añadir fila",
    removeRow: "Eliminar fila",
  },
};
