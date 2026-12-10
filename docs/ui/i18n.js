/* Chuỗi giao diện vi/en cho các màn mock. Không mạng, không localStorage, không cookie. */
var STRINGS = {
  vi: {
    "tab.start": "Bắt đầu", "tab.shoot": "Chụp", "tab.review": "Dò lại", "tab.explain": "Giải thích",
    "app.name": "HealthNote Explainer",
    "lang.h": "Ngôn ngữ", "lang.vi": "Tiếng Việt", "lang.en": "English", "lang.zh": "中文", "lang.es": "Español", "lang.ja": "日本語",
    "age.label": "Tôi từ 18 tuổi trở lên", "age.note": "Chỉ dành cho người từ 18 tuổi",
    "start.btn": "Bắt đầu", "start.reason": "Đánh dấu ô trên để tiếp tục",
    "disc.top": "App này giúp bạn hiểu phiếu xét nghiệm, không phải chẩn đoán. Hãy hỏi bác sĩ.",
    "disc.short": "Để hiểu phiếu, không phải chẩn đoán. Hãy hỏi bác sĩ.",
    "disc.end": "Nội dung này để hiểu phiếu, không phải chẩn đoán và không thay lời bác sĩ. Hãy hỏi bác sĩ về mọi điều bạn thắc mắc.",
    "priv.h": "Riêng tư",
    "priv.1": "Ảnh chỉ ở trên máy của bạn và được gửi một lần để đọc. App không lưu ảnh và không có tài khoản.",
    "priv.2": "App dùng Gemini API của Google để đọc phiếu.",
    "priv.3": "Điều khoản của Google cấm lời khuyên y tế, nên app chỉ giải thích, không khuyên chữa bệnh.",
    "acc.link": "Về độ chính xác",

    "sample.mark": "PHIẾU MẪU — DỮ LIỆU GIẢ", "lab.name": "Phòng xét nghiệm Mẫu An Bình",
    "t.chol": "Cholesterol toàn phần", "t.glu": "Glucose", "t.trig": "Triglycerid", "t.kal": "Kali", "t.a": "Mục mẫu A", "t.b": "Mục mẫu B",
    "unit": "mmol/L",
    "chol.v": "5,8", "chol.r": "< 5,2", "glu.v": "5,1", "glu.r": "3,9–5,6", "trig.v": "1,9", "trig.r": "", "kal.v": "6,8", "kal.r": "3,5–5,0", "a.v": "12", "b.v": "7",
    "stamp.ok": "Bình thường", "stamp.warn": "Lệch", "stamp.danger": "Nguy hiểm", "stamp.unknown": "Không xác định", "stamp.nosrc": "Chưa có nguồn",

    "shoot.h": "Chụp phiếu xét nghiệm", "shoot.cam": "Chụp ảnh", "shoot.lib": "Chọn từ thư viện",
    "tips.h": "Mẹo để ảnh dễ đọc", "tips.1": "Chụp ở nơi đủ sáng.", "tips.2": "Giữ máy thẳng, phiếu không bị nghiêng.", "tips.3": "Thấy hết mép giấy trong khung.",
    "prev.h": "Ảnh xem trước", "prev.cap": "Trang 1 / 4", "shoot.add": "Thêm trang (tối đa 4)", "shoot.next": "Đọc phiếu",
    "st.h": "Các trạng thái (cho dev)",
    "st.read.t": "Đang đọc phiếu", "st.read.d": "App đang đọc ảnh. Việc này thường dưới 30 giây.",
    "st.blur.t": "Ảnh bị mờ hoặc tối", "st.blur.d": "Lý do: chữ trong ảnh chưa đủ rõ để đọc. Hãy chụp lại ở nơi sáng hơn.", "st.blur.b": "Chụp lại",
    "st.cam.t": "Không dùng được camera", "st.cam.d": "App chưa được phép dùng camera. Bạn có thể chọn ảnh từ thư viện.",
    "st.np.t": "Đây không phải phiếu in chữ", "st.np.d": "App chỉ nhận phiếu in chữ trên giấy.",
    "st.err.t": "Lỗi hoặc quá 30 giây", "st.err.d": "Chưa đọc được phiếu. Ảnh của bạn vẫn được giữ.", "st.err.b": "Thử lại",
    "st.lim.t": "Vượt giới hạn gọi", "st.lim.d": "Đã quá số lần đọc cho phép trong thời gian ngắn. Hãy thử lại sau ít phút.",

    "rev.h": "Dò lại với tờ phiếu", "rev.p": "So từng dòng với tờ giấy và sửa nếu app đọc sai.", "rev.zoom": "Phóng to ảnh",
    "f.name": "Tên Mục", "f.value": "Giá trị", "f.unit": "Đơn vị", "f.range": "Khoảng tham chiếu in trên phiếu", "f.flag": "Cờ in trên phiếu",
    "rev.check": "Kiểm lại dòng này", "rev.norange": "phiếu không ghi khoảng tham chiếu", "rev.del": "Xoá dòng", "rev.add": "Thêm dòng",
    "rev.done": "Tôi đã dò lại", "rev.retake": "Chụp lại",

    "dg.h": "Hãy liên hệ bác sĩ hoặc cấp cứu ngay", "dg.call": "Gọi 115", "dg.or": "hoặc số cấp cứu nơi bạn đang ở",
    "dg.concl": "Kết luận chữ trên phiếu", "dg.quote": "Kali máu cao, cần xử trí ngay.",
    "dg.bring": "Mang phiếu này tới bác sĩ.", "dg.listen": "Nghe thông điệp",

    "ex.h": "Giải thích phiếu", "ex.sum": "1 chỉ số lệch", "ex.play.l": "Phát âm thanh", "ex.all": "Nghe toàn bộ",
    "ex.pause": "Tạm dừng", "ex.resume": "Tiếp tục", "ex.stop": "Dừng", "ex.speed": "Tốc độ",
    "sp.075": "0,75", "sp.1": "1", "sp.125": "1,25",
    "ex.what": "Là gì", "ex.yours": "Của bạn", "ex.ask": "Nên hỏi bác sĩ", "ex.src": "Nguồn", "ex.listen": "Nghe",
    "chol.ph": "co-lét-xtê-rôn", "chol.what": "Một loại chất béo trong máu.",
    "chol.yours": "5,8 mmol/L, cao hơn khoảng in trên phiếu (< 5,2 mmol/L). Có nhiều nguyên nhân có thể.",
    "chol.ask": "Hỏi bác sĩ vì sao chỉ số này cao hơn khoảng in trên phiếu và có cần làm gì không.",
    "glu.ph": "glu-cô-xơ", "glu.what": "Một loại đường trong máu.",
    "glu.yours": "5,1 mmol/L, nằm trong khoảng in trên phiếu (3,9–5,6 mmol/L).", "glu.ask": "Nếu còn thắc mắc, hãy hỏi bác sĩ.",
    "ex.nosrc": "Chưa có nguồn đã kiểm cho chỉ số này, hãy hỏi bác sĩ.",
    "ex.unk": "Chưa kiểm được ngưỡng nguy hiểm, hãy hỏi bác sĩ.",
    "ex.concl": "Kết luận chữ trên phiếu", "ex.neg": "Không thấy tế bào ác tính", "ex.negask": "Hãy hỏi bác sĩ về câu này.",
    "ex.save": "Lưu danh sách câu hỏi",

    "q.h": "Câu hỏi cho bác sĩ", "q.date": "Ngày", "q.nosrc": "chưa có nguồn đã kiểm", "q.print": "In hoặc Lưu thành PDF",
    "q1": "Vì sao Cholesterol toàn phần cao hơn khoảng in trên phiếu, và tôi có cần làm gì không?",
    "q2": "Tôi có cần làm lại Triglycerid không, vì app đọc dòng này với độ tin cậy thấp?",
    "q3": "Mục mẫu A có ý nghĩa gì với tôi?",
    "q4": "Câu “Không thấy tế bào ác tính” trên phiếu có nghĩa là gì?",

    "ac.h": "Độ chính xác", "ac.tag": "chưa đo (mẫu)", "ac.intro": "Mọi số dưới đây là chỗ giữ chỗ, chưa phải kết quả đo.", "ac.back": "Quay lại màn Bắt đầu",
    "m.date": "Ngày chạy", "m.model": "Mô hình", "m.n": "Số phiếu", "m.acc": "Tỉ lệ đọc đúng", "m.cov": "Độ phủ",
    "m.miss": "Ca nguy hiểm bỏ sót", "m.false": "Cảnh báo nguy nhầm",
    "m.vio1": "Vi phạm không chẩn đoán: Đoạn soạn sẵn", "m.vio2": "Vi phạm không chẩn đoán: phần viết lại Kết luận chữ",
    "m.time": "Thời gian trung vị", "m.cost": "Chi phí mỗi phiếu",
    "lim.h": "Giới hạn đã biết",
    "lim.1": "Bộ phiếu mẫu là mô phỏng, nên số liệu không đại diện cho mọi phiếu thật.",
    "lim.2": "Điều khoản Gemini của Google không cho lời khuyên y tế và chỉ dành cho người từ 18 tuổi.",
    "lim.3": "Bản mẫu này chỉ có tiếng Việt và tiếng Anh. Ở bản thật, bản dịch tiếng Trung, Tây Ban Nha và Nhật chưa có người bản ngữ rà soát.",
    "lang.todo": "Bản mẫu chỉ có tiếng Việt và tiếng Anh; tiếng Trung, Tây Ban Nha và Nhật có ở bản thật.",
    "trig.unk": "Phiếu không in khoảng tham chiếu cho dòng này nên app không so được, hãy hỏi bác sĩ.",
    "lim.4": "Giọng đọc có thể phát âm lệch.",
    "lim.5": "Lệnh chạy lại phép đo nằm trong README (sẽ có).",

    "ix.h": "Các màn mock (dữ liệu giả)",
    "ix.1": "01 Bắt đầu", "ix.1d": "Chọn ngôn ngữ, xác nhận 18 tuổi, lời miễn trừ, riêng tư.",
    "ix.2": "02 Chụp", "ix.2d": "Chụp hoặc chọn ảnh, mẹo, các trạng thái lỗi.",
    "ix.3": "03 Dò lại", "ix.3d": "So từng dòng với tờ phiếu và sửa.",
    "ix.4": "04 Nguy hiểm", "ix.4d": "Màn thay thế khi có chỉ số nguy hiểm, không giải thích.",
    "ix.5": "05 Giải thích", "ix.5d": "Từng Mục, nghe, lời miễn trừ.",
    "ix.6": "06 Câu hỏi (in)", "ix.6d": "Danh sách câu hỏi để in hoặc lưu PDF.",
    "ix.7": "07 Độ chính xác", "ix.7d": "Bảng số liệu (chưa đo) và giới hạn đã biết."
  },
  en: {
    "tab.start": "Start", "tab.shoot": "Photo", "tab.review": "Check", "tab.explain": "Explain",
    "app.name": "HealthNote Explainer",
    "lang.h": "Language", "lang.vi": "Tiếng Việt", "lang.en": "English", "lang.zh": "中文", "lang.es": "Español", "lang.ja": "日本語",
    "age.label": "I am 18 years old or older", "age.note": "For people aged 18 and over only",
    "start.btn": "Start", "start.reason": "Tick the box above to continue",
    "disc.top": "This app helps you understand a lab sheet. It is not a diagnosis. Ask your doctor.",
    "disc.short": "To help you understand the sheet, not a diagnosis. Ask your doctor.",
    "disc.end": "This is to help you understand the sheet. It is not a diagnosis and does not replace your doctor. Ask your doctor about anything you are unsure of.",
    "priv.h": "Privacy",
    "priv.1": "Your photo stays on your device and is sent once to be read. The app does not store it and has no accounts.",
    "priv.2": "The app uses Google's Gemini API to read the sheet.",
    "priv.3": "Google's terms forbid medical advice, so the app only explains and never advises treatment.",
    "acc.link": "About accuracy",

    "sample.mark": "SAMPLE SHEET — FAKE DATA", "lab.name": "Sample An Binh Laboratory",
    "t.chol": "Total cholesterol", "t.glu": "Glucose", "t.trig": "Triglycerides", "t.kal": "Potassium", "t.a": "Sample item A", "t.b": "Sample item B",
    "unit": "mmol/L",
    "chol.v": "5.8", "chol.r": "< 5.2", "glu.v": "5.1", "glu.r": "3.9–5.6", "trig.v": "1.9", "trig.r": "", "kal.v": "6.8", "kal.r": "3.5–5.0", "a.v": "12", "b.v": "7",
    "stamp.ok": "Normal", "stamp.warn": "Out of range", "stamp.danger": "Dangerous", "stamp.unknown": "Unknown", "stamp.nosrc": "No source yet",

    "shoot.h": "Photograph the lab sheet", "shoot.cam": "Take photo", "shoot.lib": "Choose from library",
    "tips.h": "Tips for a readable photo", "tips.1": "Use good light.", "tips.2": "Hold the phone straight so the sheet is not tilted.", "tips.3": "Show all edges of the paper in the frame.",
    "prev.h": "Preview", "prev.cap": "Page 1 / 4", "shoot.add": "Add page (up to 4)", "shoot.next": "Read sheet",
    "st.h": "States (for devs)",
    "st.read.t": "Reading the sheet", "st.read.d": "The app is reading the photo. This usually takes under 30 seconds.",
    "st.blur.t": "Photo is blurry or dark", "st.blur.d": "Reason: the text in the photo is not clear enough to read. Please retake it in brighter light.", "st.blur.b": "Retake",
    "st.cam.t": "Camera unavailable", "st.cam.d": "The app is not allowed to use the camera. You can choose a photo from your library.",
    "st.np.t": "This is not a printed-text sheet", "st.np.d": "The app only accepts printed-text lab sheets on paper.",
    "st.err.t": "Error or over 30 seconds", "st.err.d": "The sheet could not be read. Your photo is kept.", "st.err.b": "Try again",
    "st.lim.t": "Request limit reached", "st.lim.d": "Too many reads in a short time. Please try again in a few minutes.",

    "rev.h": "Check against the paper sheet", "rev.p": "Compare each line with the paper and fix anything the app read wrongly.", "rev.zoom": "Zoom in on photo",
    "f.name": "Item name", "f.value": "Value", "f.unit": "Unit", "f.range": "Reference range printed on the sheet", "f.flag": "Flag printed on the sheet",
    "rev.check": "Check this line again", "rev.norange": "the sheet does not print a reference range", "rev.del": "Delete line", "rev.add": "Add line",
    "rev.done": "I have checked it", "rev.retake": "Retake",

    "dg.h": "Contact a doctor or emergency services now", "dg.call": "Call 115", "dg.or": "or the emergency number where you are",
    "dg.concl": "Written conclusion on the sheet", "dg.quote": "High blood potassium, needs urgent attention.",
    "dg.bring": "Bring this sheet to a doctor.", "dg.listen": "Listen to message",

    "ex.h": "Sheet explained", "ex.sum": "1 value out of range", "ex.play.l": "Audio playback", "ex.all": "Listen to all",
    "ex.pause": "Pause", "ex.resume": "Resume", "ex.stop": "Stop", "ex.speed": "Speed",
    "sp.075": "0.75", "sp.1": "1", "sp.125": "1.25",
    "ex.what": "What it is", "ex.yours": "Yours", "ex.ask": "Ask your doctor", "ex.src": "Source", "ex.listen": "Listen",
    "chol.ph": "kuh-LESS-ter-all", "chol.what": "A type of fat in the blood.",
    "chol.yours": "5.8 mmol/L, higher than the range printed on the sheet (< 5.2 mmol/L). There can be many causes.",
    "chol.ask": "Ask your doctor why this value is higher than the printed range and whether anything needs to be done.",
    "glu.ph": "GLOO-kose", "glu.what": "A type of sugar in the blood.",
    "glu.yours": "5.1 mmol/L, within the range printed on the sheet (3.9–5.6 mmol/L).", "glu.ask": "If you have questions, ask your doctor.",
    "ex.nosrc": "There is no checked source for this value yet. Ask your doctor.",
    "ex.unk": "The danger threshold could not be checked. Ask your doctor.",
    "ex.concl": "Written conclusion on the sheet", "ex.neg": "No malignant cells seen", "ex.negask": "Ask your doctor about this sentence.",
    "ex.save": "Save question list",

    "q.h": "Questions for my doctor", "q.date": "Date", "q.nosrc": "no checked source yet", "q.print": "Print or Save as PDF",
    "q1": "Why is total cholesterol higher than the range printed on the sheet, and do I need to do anything?",
    "q2": "Should I repeat the triglycerides test, since the app read this line with low confidence?",
    "q3": "What does sample item A mean for me?",
    "q4": "What does “No malignant cells seen” on the sheet mean?",

    "ac.h": "Accuracy", "ac.tag": "not measured (sample)", "ac.intro": "Every number below is a placeholder, not a measured result.", "ac.back": "Back to Start",
    "m.date": "Run date", "m.model": "Model", "m.n": "Number of sheets", "m.acc": "Correct-read rate", "m.cov": "Coverage",
    "m.miss": "Missed dangerous cases", "m.false": "False danger alerts",
    "m.vio1": "No-diagnosis violations: prewritten passages", "m.vio2": "No-diagnosis violations: rewritten written conclusions",
    "m.time": "Median time", "m.cost": "Cost per sheet",
    "lim.h": "Known limits",
    "lim.1": "The sample set is simulated, so the numbers do not represent every real sheet.",
    "lim.2": "Google's Gemini terms forbid medical advice and are for people aged 18 and over.",
    "lim.3": "This mock-up has Vietnamese and English only. In the real app, the Chinese, Spanish and Japanese translations have not been reviewed by native speakers.",
    "lang.todo": "This mock-up has Vietnamese and English only; Chinese, Spanish and Japanese are in the real app.",
    "trig.unk": "The sheet prints no reference range for this line, so the app cannot compare it. Please ask your doctor.",
    "lim.4": "The voice may mispronounce some words.",
    "lim.5": "The command to rerun the measurement is in the README (to come).",

    "ix.h": "Mock screens (fake data)",
    "ix.1": "01 Start", "ix.1d": "Choose language, confirm age 18, disclaimer, privacy.",
    "ix.2": "02 Photo", "ix.2d": "Take or choose a photo, tips, error states.",
    "ix.3": "03 Check", "ix.3d": "Compare each line with the sheet and fix it.",
    "ix.4": "04 Danger", "ix.4d": "Replacement screen for a dangerous value, no explanation.",
    "ix.5": "05 Explain", "ix.5d": "Each item, listen, disclaimer.",
    "ix.6": "06 Questions (print)", "ix.6d": "Question list to print or save as PDF.",
    "ix.7": "07 Accuracy", "ix.7d": "Metrics table (not measured) and known limits."
  }
};

(function () {
  var params = new URLSearchParams(location.search);
  var lang = params.get("lang");
  if (!STRINGS[lang]) lang = "vi"; // zh/es/ja chưa có bản dịch trong bản mẫu
  var dict = STRINGS[lang];
  function t(k) { return k in dict ? dict[k] : STRINGS.vi[k]; }

  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    var v = t(el.getAttribute("data-i18n"));
    if (v === undefined) return;
    if (el.tagName === "INPUT") el.value = v; else el.textContent = v;
  });
  document.querySelectorAll("[data-i18n-label]").forEach(function (el) {
    var v = t(el.getAttribute("data-i18n-label"));
    if (v !== undefined) el.setAttribute("aria-label", v);
  });

  document.querySelectorAll("[data-lang]").forEach(function (b) {
    if (!STRINGS[b.getAttribute("data-lang")]) { b.disabled = true; b.setAttribute("aria-pressed", "false"); return; }
    b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    b.addEventListener("click", function () { location.search = "?lang=" + b.getAttribute("data-lang"); });
  });

  if (lang !== "vi") {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (/^[\w-]+\.html$/.test(h)) a.setAttribute("href", h + "?lang=" + lang);
    });
  }
})();
