import type { Lang } from "@/lib/types";

// Chữ đọc to cố định cho màn nguy hiểm: không tên Mục, không giá trị, không trích Kết luận.
export const DANGER_SPOKEN: Record<Lang, string> = {
  vi: "Một số kết quả trên tờ này có thể cần chú ý khẩn cấp. Hãy gọi số cấp cứu 115 hoặc đến cơ sở y tế gần nhất, và mang theo tờ này.",
  en: "Some results on this sheet may need urgent attention. Call your local emergency number or go to the nearest clinic, and bring this sheet.",
  zh: "这张单子上的一些结果可能需要紧急关注。请拨打当地急救电话，或前往最近的诊所，并带上这张单子。",
  ja: "この用紙の一部の結果は、至急の対応が必要な可能性があります。地域の緊急電話番号に連絡するか、最寄りの診療所へ行き、この用紙を持参してください。",
  es: "Algunos resultados de esta hoja pueden necesitar atención urgente. Llame a su número de emergencias local o acuda a la clínica más cercana, y lleve esta hoja.",
};
