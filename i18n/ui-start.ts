import type { Lang } from "@/lib/types";

export const UI_START: Record<Lang, { purpose: string; privLine1: string; privLine2: string; accuracyLink: string }> = {
  vi: {
    purpose: "Hiểu phiếu xét nghiệm của bạn bằng lời dễ hiểu.",
    privLine1: "Ảnh chỉ được gửi một lần tới Gemini của Google để đọc. App không lưu ảnh và không có tài khoản.",
    privLine2: "Bản demo này chỉ dùng phiếu mẫu tự soạn, không bao giờ dùng phiếu thật.",
    accuracyLink: "App này chính xác đến đâu?",
  },
  en: {
    purpose: "Understand your lab sheet in plain words.",
    privLine1: "Your photo is sent once to Google Gemini to be read. The app does not store it and has no accounts.",
    privLine2: "This demo uses only made-up sample sheets, never real ones.",
    accuracyLink: "How accurate is this app?",
  },
  zh: {
    purpose: "用通俗的话看懂您的检验单。",
    privLine1: "照片只会发送一次给 Google Gemini 来识别。应用不会保存照片，也没有账号。",
    privLine2: "此演示版只使用虚构的样例单，绝不使用真实的单子。",
    accuracyLink: "这个应用有多准确？",
  },
  ja: {
    purpose: "検査結果の用紙を、わかりやすい言葉で理解できます。",
    privLine1: "写真は読み取りのため Google Gemini に一度だけ送信されます。アプリは写真を保存せず、アカウントもありません。",
    privLine2: "このデモでは架空のサンプル用紙だけを使い、本物の用紙は使いません。",
    accuracyLink: "このアプリの正確さについて",
  },
  es: {
    purpose: "Entienda su hoja de laboratorio con palabras sencillas.",
    privLine1: "Su foto se envía una sola vez a Google Gemini para leerla. La app no la guarda y no hay cuentas.",
    privLine2: "Esta demo usa solo hojas de ejemplo inventadas, nunca hojas reales.",
    accuracyLink: "¿Qué tan precisa es esta app?",
  },
};
