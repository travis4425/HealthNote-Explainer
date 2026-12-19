import type { Lang } from "@/lib/types";

export const UI_START: Record<Lang, { purpose: string; privDemo: string; privLine1: string; accuracyLink: string }> = {
  vi: {
    purpose: "Hiểu phiếu xét nghiệm của bạn bằng lời dễ hiểu.",
    privDemo: "Bản demo chỉ dùng phiếu mẫu tự tạo, không có ảnh nào của bạn được gửi đi. Phiếu mẫu được đọc bằng Google Gemini. App không lưu dữ liệu và không có tài khoản.",
    privLine1: "Ảnh chỉ được gửi một lần tới Gemini của Google để đọc. App không lưu ảnh và không có tài khoản.",
    accuracyLink: "App này chính xác đến đâu?",
  },
  en: {
    purpose: "Understand your lab sheet in plain words.",
    privDemo: "This demo uses only made-up sample sheets; none of your photos are sent anywhere. The sample sheets are read with Google Gemini. The app stores no data and has no accounts.",
    privLine1: "Your photo is sent once to Google Gemini to be read. The app does not store it and has no accounts.",
    accuracyLink: "How accurate is this app?",
  },
  zh: {
    purpose: "用通俗的话看懂您的检验单。",
    privDemo: "此演示版只使用自制的样例单，不会发送您的任何照片。样例单由 Google Gemini 识别。应用不保存数据，也没有账号。",
    privLine1: "照片只会发送一次给 Google Gemini 来识别。应用不会保存照片，也没有账号。",
    accuracyLink: "这个应用有多准确？",
  },
  ja: {
    purpose: "検査結果の用紙を、わかりやすい言葉で理解できます。",
    privDemo: "このデモは自作のサンプル用紙だけを使い、あなたの写真は一切送信されません。サンプル用紙は Google Gemini で読み取ります。アプリはデータを保存せず、アカウントもありません。",
    privLine1: "写真は読み取りのため Google Gemini に一度だけ送信されます。アプリは写真を保存せず、アカウントもありません。",
    accuracyLink: "このアプリの正確さについて",
  },
  es: {
    purpose: "Entienda su hoja de laboratorio con palabras sencillas.",
    privDemo: "Esta demo usa solo hojas de ejemplo creadas para ella; no se envía ninguna foto suya. Las hojas de ejemplo se leen con Google Gemini. La app no guarda datos y no hay cuentas.",
    privLine1: "Su foto se envía una sola vez a Google Gemini para leerla. La app no la guarda y no hay cuentas.",
    accuracyLink: "¿Qué tan precisa es esta app?",
  },
};
