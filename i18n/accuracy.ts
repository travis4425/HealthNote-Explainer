import type { Lang } from "@/lib/types";

export type AccuracyText = {
  title: string;
  placeholder: string;
  runDate: string;
  model: string;
  fixtures: string;
  read: string;
  dangerMissed: string;
  prewritten: string;
  rewritten: string;
  notRun: string;
  limitsTitle: string;
  syntheticNote: string;
  translationNote: string;
  geminiNote: string;
  scoreNote: string;
  back: string;
};

export const ACCURACY_TEXT: Record<Lang, AccuracyText> = {
  vi: {
    title: "Về độ chính xác",
    placeholder: "Chưa có số liệu đo thực tế. Các con số sẽ hiện ở đây sau khi chạy báo cáo đo.",
    runDate: "Ngày chạy",
    model: "Mô hình",
    fixtures: "Số phiếu mẫu",
    read: "Đọc đúng",
    dangerMissed: "Ca nguy hiểm bị bỏ sót",
    prewritten: "Vi phạm không chẩn đoán: đoạn soạn sẵn",
    rewritten: "Vi phạm không chẩn đoán: phần viết lại",
    notRun: "chưa chạy",
    limitsTitle: "Giới hạn đã biết",
    syntheticNote: "Bộ phiếu mẫu là dữ liệu mô phỏng, nên các con số không đại diện cho mọi phiếu xét nghiệm thật.",
    translationNote: "Bản dịch tiếng Trung, Tây Ban Nha và Nhật chưa được người bản ngữ rà soát.",
    geminiNote: "Điều khoản dùng miễn phí của Gemini (Google) không cho phép lời khuyên y tế và chỉ dành cho người từ 18 tuổi.",
    scoreNote: "Cách chấm: khoảng trắng quanh dấu gạch trong khoảng tham chiếu không đổi nghĩa; µ (U+00B5), μ (U+03BC) và u là cùng một ký hiệu trong đơn vị. Không quy đổi đơn vị.",
    back: "Quay lại màn Bắt đầu",
  },
  en: {
    title: "About accuracy",
    placeholder: "No measured numbers yet. Figures will appear here after the accuracy report is run.",
    runDate: "Run date",
    model: "Model",
    fixtures: "Sample sheets",
    read: "Read correctly",
    dangerMissed: "Danger cases missed",
    prewritten: "Non-diagnosis violations: prewritten text",
    rewritten: "Non-diagnosis violations: rewritten part",
    notRun: "not run",
    limitsTitle: "Known limits",
    syntheticNote: "The sample set is synthetic, so these numbers do not represent all real lab sheets.",
    translationNote: "The Chinese, Spanish and Japanese translations have not been reviewed by native speakers.",
    geminiNote: "Google's Gemini free-tier terms do not allow medical advice and are for users aged 18 or older.",
    scoreNote: "Scoring: spaces around dashes in reference ranges do not change meaning; µ (U+00B5), μ (U+03BC) and u are the same symbol in units. Units are never converted.",
    back: "Back to Start",
  },
  zh: {
    title: "关于准确度",
    placeholder: "暂无实测数据。运行准确度报告后，数字会显示在这里。",
    runDate: "运行日期",
    model: "模型",
    fixtures: "样本单数量",
    read: "读取正确",
    dangerMissed: "漏掉的危险情况",
    prewritten: "不作诊断违规：预先撰写的文字",
    rewritten: "不作诊断违规：改写部分",
    notRun: "未运行",
    limitsTitle: "已知限制",
    syntheticNote: "样本集为合成数据，因此这些数字不代表所有真实检验单。",
    translationNote: "中文、西班牙文和日文译文尚未经母语者审校。",
    geminiNote: "Google Gemini 免费版条款不允许提供医疗建议，且仅限 18 岁以上使用。",
    scoreNote: "评分规则：参考范围中连字符前后的空格不影响含义；单位中的 µ (U+00B5)、μ (U+03BC) 和 u 视为同一符号。不做单位换算。",
    back: "返回开始页",
  },
  ja: {
    title: "精度について",
    placeholder: "実測値はまだありません。精度レポートの実行後にここへ表示されます。",
    runDate: "実行日",
    model: "モデル",
    fixtures: "サンプル票の数",
    read: "正しく読み取れた数",
    dangerMissed: "見逃した危険なケース",
    prewritten: "診断をしない原則への違反：定型文",
    rewritten: "診断をしない原則への違反：書き換え部分",
    notRun: "未実行",
    limitsTitle: "既知の制限",
    syntheticNote: "サンプルは合成データのため、この数値は実際のすべての検査票を表すものではありません。",
    translationNote: "中国語・スペイン語・日本語の翻訳はネイティブによる確認を受けていません。",
    geminiNote: "GoogleのGemini無料枠の規約は医療上の助言を認めておらず、18歳以上が対象です。",
    scoreNote: "採点ルール：基準値のハイフン前後の空白は意味を変えません。単位の µ (U+00B5)、μ (U+03BC)、u は同一の記号として扱います。単位の換算は行いません。",
    back: "開始画面に戻る",
  },
  es: {
    title: "Sobre la precisión",
    placeholder: "Aún no hay cifras medidas. Los números aparecerán aquí tras ejecutar el informe de precisión.",
    runDate: "Fecha de ejecución",
    model: "Modelo",
    fixtures: "Hojas de muestra",
    read: "Leídas correctamente",
    dangerMissed: "Casos peligrosos omitidos",
    prewritten: "Infracciones de no diagnóstico: texto predefinido",
    rewritten: "Infracciones de no diagnóstico: parte reescrita",
    notRun: "no ejecutado",
    limitsTitle: "Límites conocidos",
    syntheticNote: "El conjunto de muestra es sintético, así que estas cifras no representan todas las hojas reales.",
    translationNote: "Las traducciones al chino, español y japonés no han sido revisadas por hablantes nativos.",
    geminiNote: "Los términos gratuitos de Gemini (Google) no permiten consejo médico y son para mayores de 18 años.",
    scoreNote: "Puntuación: los espacios alrededor de los guiones en los rangos de referencia no cambian el significado; µ (U+00B5), μ (U+03BC) y u son el mismo símbolo en las unidades. Nunca se convierten unidades.",
    back: "Volver al inicio",
  },
};
