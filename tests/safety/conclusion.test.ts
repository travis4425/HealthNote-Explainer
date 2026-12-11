import { describe, expect, it } from "vitest";
import { analyzeConclusion } from "@/lib/safety/conclusion";
import { loadCues, loadKeywords } from "@/lib/safety/conclusion-data";

type Span = { start: number; end: number };
type Cause = Span & { keywordId: string };

function clauseSlices(text: string, spans: Span[]) {
  return spans.map(({ start, end }) => text.slice(start, end));
}

describe("analyzeConclusion examples from design section 5", () => {
  const examples: [lang: string, text: string, expected: string[] | "verbatim", clause?: string][] = [
    ["vi", "Không thấy tế bào ác tính.", "verbatim"],
    ["vi", "Không loại trừ ác tính.", ["K01"]],
    ["vi", "Không thấy hình ảnh nghi ngờ ác tính.", "verbatim"],
    ["vi", "Nghi ngờ ác tính, không thấy hạch.", ["K01"]],
    ["vi", "Nghi ngờ ác tính, hạch nách âm tính.", ["K01"]],
    ["vi", "Ung thư biểu mô tuyến, hạch nách âm tính.", ["K01"]],
    ["vi", "Không thấy hạch, nghi ngờ ác tính.", ["K01"]],
    ["en", "No lymphadenopathy, suspicious for malignancy.", ["K01"]],
    ["ja", "悪性を疑う、リンパ節転移なし。", ["K01", "K02"]],
    ["vi", "Không thấy tràn khí màng phổi, ghi nhận thuyên tắc phổi.", ["K06"]],
    ["vi", "Không phát hiện thấy xuất huyết não.", "verbatim"],
    ["vi", "Nghi ngờ ác tính, không thấy di căn.", ["K01", "K02"]],
    ["vi", "Không thấy u, nhưng có tràn khí màng phổi.", ["K04"], "có tràn khí màng phổi"],
    ["vi", "Không thấy tràn khí màng phổi, có thuyên tắc phổi.", ["K06"]],
    ["vi", "Không thấy xuất huyết não, tràn khí màng phổi.", "verbatim"],
    ["en", "Pulmonary embolism present, pneumothorax absent.", ["K06"]],
    ["vi", "Xét nghiệm tầm soát ung thư.", "verbatim"],
    ["vi", "Loại trừ thai ngoài tử cung.", ["K07"]],
    ["vi", "Đã loại trừ thai ngoài tử cung.", "verbatim"],
    ["en", "No evidence of malignancy.", "verbatim"],
    ["en", "Malignancy cannot be excluded.", ["K01"]],
    ["en", "No acute intracranial hemorrhage.", "verbatim"],
    ["en", "Stroke volume within normal limits.", "verbatim"],
    ["zh", "未见恶性肿瘤细胞。", "verbatim"],
    ["zh", "不能排除恶性。", ["K01"]],
    ["ja", "悪性所見なし。", "verbatim"],
    ["ja", "悪性の可能性は否定できない。", ["K01"]],
    ["ja", "悪性細胞は少ない。", ["K01"]],
    ["ja", "肺塞栓あり、気胸なし。", ["K06"]],
    ["es", "Sin evidencia de malignidad.", "verbatim"],
    ["es", "No se descarta malignidad.", ["K01"]],
  ];

  it.each(examples)("%s | %s", (_lang, text, expected, clause = text.slice(0, -1)) => {
    const { causes, verbatim } = analyzeConclusion(text);

    if (expected === "verbatim") {
      expect(causes).toEqual([]);
      expect(clauseSlices(text, verbatim)).toEqual([clause]);
    } else {
      expect(causes.map(({ keywordId }: Cause) => keywordId).sort()).toEqual(expected);
      expect(clauseSlices(text, causes)).toEqual(expected.map(() => clause));
    }
  });

  it("mọi | Ác tính. Malignancy. 恶性。悪性。Malignidad.", () => {
    const text = "Ác tính. Malignancy. 恶性。悪性。Malignidad.";
    const { causes, verbatim } = analyzeConclusion(text);

    expect(causes.map(({ keywordId }: Cause) => keywordId)).toEqual(Array(5).fill("K01"));
    expect(clauseSlices(text, causes)).toEqual(["Ác tính", "Malignancy", "恶性", "悪性", "Malignidad"]);
    expect(verbatim).toEqual([]);
  });
});

describe("analyzeConclusion clause offsets", () => {
  it.each(["NFC", "NFD"])("slices original UTF-16 text after accents, Han and emoji (%s)", (form) => {
    const prefix = "Kết quả 🧪 đã đối chiếu với 复查。 ".normalize(form);
    const clause = "🩺 Tế bào ác tính ở vú".normalize(form);
    const verbatimClause = "Không thấy tế bào ác tính".normalize(form);
    const text = `${prefix}${clause}； ${verbatimClause}。`;
    const verbatimStart = prefix.length + clause.length + "； ".length;
    const { causes, verbatim } = analyzeConclusion(text);

    expect(causes).toEqual([{ keywordId: "K01", start: prefix.length, end: prefix.length + clause.length }]);
    expect(verbatim).toEqual([{ start: verbatimStart, end: verbatimStart + verbatimClause.length }]);
    expect(clauseSlices(text, causes)).toEqual([clause]);
    expect(clauseSlices(text, verbatim)).toEqual([verbatimClause]);
  });

  it.each([
    ".", ";", "!", "?", "。", "；", "！", "？", "\n", "\r\n",
  ])("splits at %j and ends the preceding negation", (separator) => {
    const first = "Không thấy ác tính";
    const second = "Thuyên tắc phổi";
    const text = `${first}${separator} ${second}`;
    const { causes, verbatim } = analyzeConclusion(text);

    expect(causes).toEqual([{ keywordId: "K06", start: text.length - second.length, end: text.length }]);
    expect(clauseSlices(text, causes)).toEqual([second]);
    expect(clauseSlices(text, verbatim)).toEqual([first]);
  });

  it.each([
    "nhưng", "tuy nhiên", "but", "however", "although", "pero", "sin embargo", "aunque",
    "但", "但是", "然而", "しかし", "ただし",
  ])("splits at the terminator %s", (terminator) => {
    const first = "Không thấy tràn khí màng phổi";
    const second = "肺栓塞";
    const text = `${first} ${terminator} ${second}`;
    const { causes, verbatim } = analyzeConclusion(text);

    expect(clauseSlices(text, causes)).toEqual([second]);
    expect(clauseSlices(text, verbatim)).toEqual([first]);
  });

  it("keeps the decimal point and commas inside the original clause", () => {
    const clause = "Tổn thương 5.8 mm, tế bào ác tính";
    const text = `${clause}. `;
    const { causes } = analyzeConclusion(text);

    expect(clauseSlices(text, causes)).toEqual([clause]);
  });

  it("sorts both lists by start and deduplicates only within each clause", () => {
    const text = "Di căn, di căn, ác tính; Không thấy ác tính, di căn; Ác tính; Đã loại trừ di căn";
    const { causes, verbatim } = analyzeConclusion(text);
    const first = "Di căn, di căn, ác tính";
    const second = "Ác tính";

    expect(causes.map(({ keywordId }: Cause) => keywordId).sort()).toEqual(["K01", "K01", "K02"]);
    expect(clauseSlices(text, causes)).toEqual([first, first, second]);
    expect(clauseSlices(text, verbatim)).toEqual(["Không thấy ác tính, di căn", "Đã loại trừ di căn"]);
  });
});

describe("analyzeConclusion matching and negation scope", () => {
  it.each([
    "", "Kết quả trong giới hạn bình thường.", "No acute findings.",
    "xmalignancy malignancyx 2malignancy malignancy2 émalignancy malignancyé",
  ])("returns empty lists without a whole severe term in %j", (text) => {
    expect(analyzeConclusion(text)).toEqual({ causes: [], verbatim: [] });
  });

  const scopeCases: [string, string, string | "verbatim"][] = [
    ["ignores case and Vietnamese accents", "AC TINH", "K01"],
    ["normalizes Vietnamese đ", "DOT QUY", "K12"],
    ["ignores English case", "METASTASIS", "K02"],
    ["ignores Spanish accents", "metástasis", "K02"],
    ["normalizes full-width Latin", "ＭＥＴＡＳＴＡＳＩＳ", "K02"],
    ["matches Han substrings", "提示肺栓塞征象", "K06"],
    ["matches kana substrings", "胃がん細胞", "K01"],
    ["does not match nghi in nghiệm", "Không thấy hạch, nghiệm pháp xác định ác tính", "verbatim"],
    ["reads ruled out as an after cue", "Malignancy ruled out", "verbatim"],
    ["reads rule out as unresolved", "Rule out malignancy", "K01"],
    ["allows three intervening words", "No clearly identifiable acute malignancy", "verbatim"],
    ["disallows four intervening words", "No clearly identifiable definite acute malignancy", "K01"],
    ["allows six intervening Han characters", "无甲乙丙丁戊己恶性", "verbatim"],
    ["disallows seven intervening Han characters", "无甲乙丙丁戊己庚恶性", "K01"],
    ["allows six intervening kana", "非あいうえおか悪性", "verbatim"],
    ["disallows seven intervening kana", "非あいうえおかき悪性", "K01"],
    ["applies a before cue forward only", "Malignancy no evidence of inflammation", "K01"],
    ["applies an after cue backward only", "Ruled out inflammation in malignant tissue", "K01"],
    ["lets double override after negation", "Không loại trừ ác tính âm tính", "K01"],
    ["lets active suspicion override negation of the keyword", "Nghi ngờ, ác tính âm tính", "K01"],
    ["suppresses suspicion inside after scope", "悪性を疑う所見なし", "verbatim"],
    ["blocks before scope at an affirmative without a comma", "Không thấy hạch kèm thuyên tắc phổi", "K06"],
    ["blocks after scope at an affirmative without a comma", "Malignancy present inflammation absent", "K01"],
    ["ignores affirmatives overlapping negation", "Không có tràn khí màng phổi", "verbatim"],
    ["ignores affirmatives overlapping suspicion", "Không thấy hình ảnh có thể ác tính", "verbatim"],
    ["ignores an opener away from a comma", "Không thấy hình ảnh ác tính", "verbatim"],
    ["treats đã được loại trừ as after negation", "Thai ngoài tử cung đã được loại trừ", "verbatim"],
    ["keeps the English screening exception verbatim", "Cancer screening recommended", "verbatim"],
    ["keeps the Japanese screening exception verbatim", "がん検診を実施", "verbatim"],
    ["still detects a separate term outside its exception", "Tầm soát ung thư cho thấy ung thư", "K01"],
    ["still detects a different keyword in a clause with an exception", "Cancer screening shows metastasis", "K02"],
  ];

  it.each(scopeCases)("%s", (_description, text, expected) => {
    const { causes, verbatim } = analyzeConclusion(text);

    if (expected === "verbatim") {
      expect(causes).toEqual([]);
      expect(clauseSlices(text, verbatim)).toEqual([text]);
    } else {
      expect(causes).toEqual([{ keywordId: expected, start: 0, end: text.length }]);
    }
  });

  it.each([",", "，", "、"])("ends after scope at %s without splitting the clause", (comma) => {
    const text = `Malignancy${comma} pneumothorax absent`;
    const { causes } = analyzeConclusion(text);

    expect(causes).toEqual([{ keywordId: "K01", start: 0, end: text.length }]);
  });

  it("keeps the same result when the supplied keyword order is reversed", () => {
    const first = "FAKE_NO FAKE_ALPHA, FAKE_OPENER FAKE_BETA";
    const text = `${first}. FAKE_ALPHA`;
    const row = { concept: "FAKE_CONCEPT", lang: "en" as const, source: "FAKE_SOURCE", exceptions: [] };
    const keywords = [
      { ...row, id: "K04" as const, terms: ["FAKE_ALPHA"] },
      { ...row, id: "K06" as const, terms: ["FAKE_BETA"] },
    ];
    const cues = [{
      lang: "en" as const,
      negationBefore: [{ text: "FAKE_NO" }],
      negationAfter: ["FAKE_NEGATION_AFTER"],
      unresolvedDouble: ["FAKE_DOUBLE"],
      unresolvedSuspicion: ["FAKE_SUSPICION"],
      affirmative: ["FAKE_AFFIRMATIVE"],
      openers: ["FAKE_OPENER"],
      terminators: ["FAKE_TERMINATOR"],
    }];

    const result = analyzeConclusion(text, { keywords, cues });

    expect(result.causes).toEqual([
      { keywordId: "K06", start: 0, end: first.length },
      { keywordId: "K04", start: first.length + 2, end: text.length },
    ]);
    expect(result.verbatim).toEqual([{ start: 0, end: first.length }]);
    expect(analyzeConclusion(text, { keywords: [...keywords].reverse(), cues })).toEqual(result);
  });
});

it("analyzes four 4000-character conclusions in under 500 ms", () => {
  const prefixClauses = [
    "Không thấy xuất huyết não, tràn khí màng phổi. ",
    "No evidence of malignancy. Cancer screening recommended. ",
    "未见恶性肿瘤细胞。悪性所見なし。",
    "Sin evidencia de malignidad. ",
  ];
  const lastClause = "Ác tính";
  const suffix = `. ${lastClause}`;
  const pages = prefixClauses.map((clause) =>
    clause.repeat(Math.ceil(4000 / clause.length)).slice(0, 4000 - suffix.length) + suffix,
  );

  const start = performance.now();
  const results = pages.map((text) => analyzeConclusion(text));
  const elapsed = performance.now() - start;

  for (const [index, { causes, verbatim }] of results.entries()) {
    expect(pages[index]).toHaveLength(4000);
    expect(causes).toContainEqual({ keywordId: "K01", start: 4000 - lastClause.length, end: 4000 });
    expect(verbatim.length).toBeGreaterThan(0);
  }
  expect(elapsed).toBeLessThan(500);
});

describe("analyzeConclusion dấu chấm thiếu khoảng trắng", () => {
  it("Không thấy u.Ác tính vẫn nâng mức (phủ định không lan sang câu sau)", () => {
    expect(analyzeConclusion("Không thấy hạch.Ác tính").causes).toHaveLength(1);
  });

  it("số thập phân 5.8 không bị cắt", () => {
    expect(analyzeConclusion("Không thấy ác tính, kích thước 5.8 cm.").causes).toHaveLength(0);
  });
});

describe("analyzeConclusion ngắt dòng Unicode", () => {
  it.each(["\u0085", "\u000b", "\u000c", "\u2028"])("ngắt mệnh đề ở U+%#", (sep) => {
    expect(analyzeConclusion(`No evidence of edema${sep}Pneumothorax`).causes).toHaveLength(1);
  });
});

describe("analyzeConclusion dấu chấm rồi dấu ngoặc hoặc nháy mở", () => {
  it.each(['"', "“", "'", "「", "(", "["])("No evidence of edema.%s Pneumothorax", (open) => {
    expect(analyzeConclusion(`No evidence of edema.${open}Pneumothorax`).causes).toHaveLength(1);
  });
});

describe("analyzeConclusion cụm không đổi không phủ định từ khoá nặng", () => {
  it.each([
    ["vi", "Không thay đổi tràn khí màng phổi"],
    ["vi", "Không có thay đổi đáng kể, tràn khí màng phổi"],
    ["vi", "Không đổi ghi nhận ác tính"],
    ["en", "No significant change in pneumothorax"],
    ["en", "No interval change in pneumothorax"],
    ["en", "No significant interval change in malignancy"],
    ["en", "No change in pneumothorax"],
    ["en", "No evidence of significant interval change in pneumothorax"],
    ["en", "Without significant interval change in pneumothorax"],
    ["en", "There is no significant change in pneumothorax"],
    ["en", "There is no interval change in pneumothorax"],
    ["en", "Pneumothorax without significant change"],
    ["en", "No evidence of interval change in pneumothorax"],
    ["en", "Pneumothorax unchanged"],
    ["zh", "气胸无明显变化"],
    ["zh", "无变化，气胸"],
    ["zh", "没有明显变化的恶性肿瘤"],
    ["ja", "気胸は変化なし"],
    ["ja", "気胸に著変なし"],
    ["ja", "悪性は変わらず"],
    ["es", "Sin cambios significativos en neumotórax"],
    ["es", "No hay cambios en malignidad"],
    ["es", "Neumotórax inalterado"],
  ])("%s: %s vẫn nâng mức", (_lang, text) => {
    expect(analyzeConclusion(text).causes.length).toBeGreaterThan(0);
  });

  it("phủ định thật bên cạnh vẫn không nâng", () => {
    expect(analyzeConclusion("No change. No evidence of pneumothorax").causes).toHaveLength(0);
    expect(analyzeConclusion("No evidence of pneumothorax, no significant change").causes).toHaveLength(0);
  });
});

describe("analyzeConclusion tối đa 2 trạng từ chen giữa Cụm chưa loại trừ", () => {
  it.each([
    ["en", "Malignancy cannot be reliably excluded"],
    ["en", "Malignancy cannot be completely excluded"],
    ["en", "Malignancy cannot reliably be excluded"],
    ["en", "Malignancy not yet excluded"],
    ["en", "Malignancy cannot be 100% excluded"],
    ["en", "Malignancy cannot be 99.9% excluded"],
    ["en", "Malignancy cannot be near-completely excluded"],
    ["vi", "Không hoàn toàn loại trừ ác tính"],
    ["vi", "Không thể hoàn toàn loại trừ ác tính"],
    ["vi", "Chưa thể nào loại trừ ác tính"],
    ["zh", "不能完全排除恶性"],
    ["zh", "不能完全排除恶性肿瘤"],
    ["ja", "悪性の可能性は完全には否定できない"],
    ["ja", "悪性を完全には否定できない"],
    ["es", "No se puede descartar totalmente malignidad"],
    ["es", "No se descarta completamente malignidad"],
  ])("%s: %s nâng mức", (_lang, text) => {
    expect(analyzeConclusion(text).causes.length).toBeGreaterThan(0);
  });

  it("ba trạng từ chen giữa thì không còn là cụm chưa loại trừ", () => {
    expect(analyzeConclusion("Malignancy cannot be one two three excluded").causes).toHaveLength(0);
  });

  it("không đổi hành vi câu phủ định thường", () => {
    expect(analyzeConclusion("Malignancy has been excluded").causes).toHaveLength(0);
    expect(analyzeConclusion("Không thấy tế bào ác tính.").causes).toHaveLength(0);
  });
});

describe("analyzeConclusion cụm nhiều khoảng trắng liền nhau", () => {
  it("không backtrack nặng", () => {
    const rows = loadCues();
    const cues = rows.map((r) => (r.lang === "en" ? { ...r, unresolvedDouble: ["cannot     be     excluded"] } : r));
    const text = "cannot " + " ".repeat(3000) + "be x";
    const t0 = Date.now();
    analyzeConclusion(text, { keywords: loadKeywords(), cues });
    expect(Date.now() - t0).toBeLessThan(500);
  });
});
