import type { Lang } from "@/lib/types";

export type ExplainText = {
  tab: string;
  h: string;
  yours: string;
  what: string;
  ask: string;
  src: string;
  srcLink: string;
  stampAbn: string;
  stampIn: string;
  stampUnk: string;
  stampNoSrc: string;
  // Câu "so với phiếu" dựng từ hướng, giá trị, đơn vị, khoảng in trên phiếu (INV-7).
  compare: (dir: "high" | "low" | "in_range", valueUnit: string, ref: string) => string;
  unknown_level: string;
  no_source: string;
  no_direction: string;
  filtered: string;
  concl: string;
  conclAsk: string;
  restFallback: string;
  disc: string;
  save: string;
  qH: string;
  qDate: string;
  print: string;
  back: string;
  retry: string;
  failH: string;
  failLevel: string;
  failTable: string;
};

const refPart = (ref: string, open: string, close: string) => (ref ? ` ${open}${ref}${close}` : "");

export const EXPLAIN_MESSAGES: Record<Lang, ExplainText> = {
  vi: {
    tab: "Giải thích",
    h: "Giải thích phiếu",
    yours: "Của bạn",
    what: "Là gì",
    ask: "Nên hỏi bác sĩ",
    src: "Nguồn",
    srcLink: "Xem nguồn",
    stampAbn: "Lệch",
    stampIn: "Trong khoảng in",
    stampUnk: "Không xác định",
    stampNoSrc: "Chưa có nguồn",
    compare: (dir, v, ref) =>
      `${v}, ${dir === "high" ? "cao hơn" : dir === "low" ? "thấp hơn" : "nằm trong"} khoảng in trên phiếu${refPart(ref, "(", ")")}.`,
    unknown_level: "Chưa kiểm được mức của chỉ số này, hãy hỏi bác sĩ.",
    no_source: "Chưa có nguồn cho mục này, hãy hỏi bác sĩ.",
    no_direction: "App chưa so được giá trị này với khoảng in trên phiếu, hãy hỏi bác sĩ.",
    filtered: "Nội dung giải thích cho mục này đã bị chặn, hãy hỏi bác sĩ.",
    concl: "Kết luận chữ trên phiếu",
    conclAsk: "Hãy hỏi bác sĩ về câu này.",
    restFallback: "Phần còn lại của kết luận chữ chưa được giải thích, hãy hỏi bác sĩ.",
    disc: "Nội dung này để hiểu phiếu, không phải chẩn đoán và không thay lời bác sĩ. Hãy hỏi bác sĩ về mọi điều bạn thắc mắc.",
    save: "Lưu danh sách câu hỏi",
    qH: "Câu hỏi cho bác sĩ",
    qDate: "Ngày",
    print: "In hoặc Lưu thành PDF",
    back: "Quay lại",
    retry: "Thử lại",
    failH: "Chưa giải thích được phiếu",
    failLevel: "Chưa kiểm được mức an toàn của phiếu này, hãy hỏi bác sĩ.",
    failTable: "Bảng bạn đã dò",
  },
  en: {
    tab: "Explain",
    h: "Explanation of your report",
    yours: "Yours",
    what: "What it is",
    ask: "Ask your doctor",
    src: "Source",
    srcLink: "Open source",
    stampAbn: "Outside range",
    stampIn: "Within printed range",
    stampUnk: "Unknown",
    stampNoSrc: "No source",
    compare: (dir, v, ref) =>
      `${v}, ${dir === "high" ? "higher than" : dir === "low" ? "lower than" : "within"} the range printed on the report${refPart(ref, "(", ")")}.`,
    unknown_level: "The level of this result could not be checked, please ask your doctor.",
    no_source: "There is no source for this item yet, please ask your doctor.",
    no_direction: "The app could not compare this value with the printed range, please ask your doctor.",
    filtered: "The explanation for this item was blocked, please ask your doctor.",
    concl: "Written conclusion on the report",
    conclAsk: "Please ask your doctor about this sentence.",
    restFallback: "The rest of the written conclusion is not explained, please ask your doctor.",
    disc: "This content helps you understand the report. It is not a diagnosis and does not replace your doctor. Ask your doctor about anything you wonder about.",
    save: "Save list of questions",
    qH: "Questions for the doctor",
    qDate: "Date",
    print: "Print or save as PDF",
    back: "Back",
    retry: "Try again",
    failH: "Could not explain the report",
    failLevel: "The safety level of this report could not be checked, please ask your doctor.",
    failTable: "The table you checked",
  },
  zh: {
    tab: "解释",
    h: "报告解释",
    yours: "您的结果",
    what: "这是什么",
    ask: "请问医生",
    src: "来源",
    srcLink: "查看来源",
    stampAbn: "超出范围",
    stampIn: "在印刷范围内",
    stampUnk: "无法确定",
    stampNoSrc: "暂无来源",
    compare: (dir, v, ref) =>
      `${v}，${dir === "high" ? "高于" : dir === "low" ? "低于" : "在"}报告上印刷的范围${dir === "in_range" ? "内" : ""}${refPart(ref, "（", "）")}。`,
    unknown_level: "无法检查该项的等级，请咨询医生。",
    no_source: "该项暂无来源，请咨询医生。",
    no_direction: "应用无法将此数值与印刷范围比较，请咨询医生。",
    filtered: "该项的解释已被拦截，请咨询医生。",
    concl: "报告上的文字结论",
    conclAsk: "请就这句话咨询医生。",
    restFallback: "文字结论的其余部分未作解释，请咨询医生。",
    disc: "本内容仅帮助理解报告，不是诊断，不能代替医生。有任何疑问请咨询医生。",
    save: "保存问题清单",
    qH: "向医生提的问题",
    qDate: "日期",
    print: "打印或另存为 PDF",
    back: "返回",
    retry: "重试",
    failH: "无法解释报告",
    failLevel: "无法检查此报告的安全等级，请咨询医生。",
    failTable: "您核对过的表格",
  },
  ja: {
    tab: "説明",
    h: "検査票の説明",
    yours: "あなたの値",
    what: "これは何か",
    ask: "医師に聞くこと",
    src: "出典",
    srcLink: "出典を開く",
    stampAbn: "範囲外",
    stampIn: "印字範囲内",
    stampUnk: "不明",
    stampNoSrc: "出典なし",
    compare: (dir, v, ref) =>
      `${v}、票に印字された範囲${refPart(ref, "（", "）")}${dir === "high" ? "より高い" : dir === "low" ? "より低い" : "の範囲内"}です。`,
    unknown_level: "この項目のレベルを確認できませんでした。医師に相談してください。",
    no_source: "この項目にはまだ出典がありません。医師に相談してください。",
    no_direction: "この値を印字範囲と比べられませんでした。医師に相談してください。",
    filtered: "この項目の説明はブロックされました。医師に相談してください。",
    concl: "票に書かれた結論",
    conclAsk: "この文について医師に聞いてください。",
    restFallback: "結論の残りの部分は説明されていません。医師に相談してください。",
    disc: "この内容は票を理解するためのもので、診断ではなく医師の説明に代わるものではありません。気になることは医師に聞いてください。",
    save: "質問リストを保存",
    qH: "医師への質問",
    qDate: "日付",
    print: "印刷またはPDFで保存",
    back: "戻る",
    retry: "再試行",
    failH: "票を説明できませんでした",
    failLevel: "この票の安全レベルを確認できませんでした。医師に相談してください。",
    failTable: "確認済みの表",
  },
  es: {
    tab: "Explicación",
    h: "Explicación del informe",
    yours: "El suyo",
    what: "Qué es",
    ask: "Pregunte al médico",
    src: "Fuente",
    srcLink: "Abrir fuente",
    stampAbn: "Fuera del rango",
    stampIn: "Dentro del rango impreso",
    stampUnk: "Desconocido",
    stampNoSrc: "Sin fuente",
    compare: (dir, v, ref) =>
      `${v}, ${dir === "high" ? "por encima del" : dir === "low" ? "por debajo del" : "dentro del"} rango impreso en el informe${refPart(ref, "(", ")")}.`,
    unknown_level: "No se pudo comprobar el nivel de este resultado, pregunte al médico.",
    no_source: "Aún no hay fuente para este elemento, pregunte al médico.",
    no_direction: "La app no pudo comparar este valor con el rango impreso, pregunte al médico.",
    filtered: "La explicación de este elemento fue bloqueada, pregunte al médico.",
    concl: "Conclusión escrita del informe",
    conclAsk: "Pregunte al médico sobre esta frase.",
    restFallback: "El resto de la conclusión escrita no está explicado, pregunte al médico.",
    disc: "Este contenido sirve para entender el informe; no es un diagnóstico ni sustituye al médico. Pregunte al médico cualquier duda.",
    save: "Guardar lista de preguntas",
    qH: "Preguntas para el médico",
    qDate: "Fecha",
    print: "Imprimir o guardar como PDF",
    back: "Volver",
    retry: "Reintentar",
    failH: "No se pudo explicar el informe",
    failLevel: "No se pudo comprobar el nivel de seguridad de este informe, pregunte al médico.",
    failTable: "La tabla que revisó",
  },
};
