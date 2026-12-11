---
title: "HealthNote Explainer — Từ khoá nặng, Cụm phủ định, Cụm chưa loại trừ cho 5 ngôn ngữ (OQ-3)"
status: Travis duyệt danh sách 10/12/2026 (E02-REQ-11, 23); mọi thay đổi cần test và deepseek-review --deep (luật 4)
created: 2026-12-10
updated: 2026-12-10
---

# Từ khoá nặng, Cụm phủ định, Cụm chưa loại trừ (OQ-3)

Trả lời OQ-3 của PRD. Bộ kiểm an toàn dùng ba danh sách này trên **Kết luận chữ** (E02-REQ-11, 22, 23, 24). Bản máy đọc: `data/severe-keywords.json` và `data/cues.json` ([01-architecture.md](01-architecture.md) mục 6).

## 1. Nguồn và mức tin cậy

| Phần | Căn cứ | Mức tin cậy |
|---|---|---|
| Nhóm Từ khoá nặng (khái niệm) | Nhóm phát hiện hình ảnh cần báo bác sĩ ngay hoặc trong ngày theo ACR Actionable Reporting Work Group: Larson PA, Berland LL, Griffith B, Kahn CE Jr, Liebscher LA. *Actionable findings and the role of IT support: report of the ACR Actionable Reporting Work Group.* J Am Coll Radiol 2014;11(6):552–558, PMID 24485759. Cộng: ví dụ "ác tính" của PRD (E02-REQ-24); cụm "critical value" mà BRN, UIA dùng ([04-thresholds.md](04-thresholds.md)) | **Chưa đối chiếu toàn văn**: trang JACR trả 403 và trang PubMed đòi cookie khi tải ngày 10/12/2026; tìm lại cùng ngày không thấy bản toàn văn mở (ResearchGate ghi không có toàn văn, ScienceDirect cần quyền truy cập). Mỗi dòng K01–K14 ở mục 3 ghi rõ đã đối chiếu với nguồn mở nào. Danh sách khái niệm do Claude soạn theo hiểu biết về bài này; Travis duyệt |
| Đối chiếu bằng nguồn mở (10/12/2026) | (1) *ACR Practice Parameter for Communication of Diagnostic Imaging Findings*, bản sửa 2025 (Resolution 9), gravitas.acr.org/PPTS/GetDocumentView?docId=74: mục "Findings that suggest a need for immediate or urgent intervention" nêu "pneumothorax, pneumoperitoneum, or a significantly misplaced line or tube". (2) Welsh Scientific Advisory Committee, *Standards for reporting critical, untoward, urgent or unexpected radiological findings*, đăng trên gov.wales 10/2019: Standard 1 "tension pneumothorax, extra-dural haematoma with compressive features, leaking aortic aneurysm, placenta praevia/abrupto"; Standard 2 "pulmonary embolism, cerebral tumour"; Standard 3 "apical lung cancer … renal-cell carcinoma … large aortic aneurysm" | Khớp K01, K03 (một dạng), K04, K06, K09 (pneumoperitoneum), K11. Không nêu K02, K05, K07, K08, K10, K12, K13, K14. WSAC có "placenta praevia/abrupto" (rau tiền đạo, rau bong non) chưa có trong danh sách; thêm hay không do Travis quyết |
| Cụm phủ định, Cụm chưa loại trừ tiếng Anh | Theo cách làm của NegEx: Chapman WW, Bridewell W, Hanbury P, Cooper GF, Buchanan BG. *A simple algorithm for identifying negated findings and diseases in discharge summaries.* J Biomed Inform 2001;34(5):301–310 | Cụm do Claude chọn lọc, không chép nguyên danh sách NegEx |
| Cụm tiếng Việt, Trung, Nhật, Tây Ban Nha | Claude soạn từ cách viết kết luận siêu âm, X-quang, giải phẫu bệnh thường gặp | Chưa có người bản ngữ rà (NFR-7); Bộ phiếu mẫu và test hai chiều là phép kiểm duy nhất |

## 2. Thuật toán (code thuần, `lib/safety/conclusion.ts`)

1. **Chuẩn hoá để so khớp:** NFKC, chữ thường, bỏ dấu thanh và dấu phụ của chữ Latin (`ác tính` → `ac tinh`, `metástasis` → `metastasis`, `đ` → `d`), giữ bảng ánh xạ vị trí về văn bản gốc. Danh sách cũng được chuẩn hoá như vậy.
2. **Áp cả 5 ngôn ngữ cùng lúc.** Kết luận chữ mang ngôn ngữ của phiếu, không phải ngôn ngữ giao diện, nên mọi danh sách đều chạy trên mọi phiếu.
3. **Tách mệnh đề:** tại `.` (chỉ khi theo sau là khoảng trắng, một chữ cái hoặc hết chuỗi; không cắt "5.8". Chữ cái ngay sau dấu chấm cũng cắt vì phiếu in hay thiếu khoảng trắng và phủ định không được lan sang câu sau; thêm 11/12/2026 sau soát DeepSeek), `;`, `!`, `?`, `。`, `；`, `！`, `？`, xuống dòng, và các từ ngắt ở mục 4.4. **Không** tách ở dấu phẩy và `、`, vì liệt kê sau một Cụm phủ định ("không thấy xuất huyết, tràn khí") là chuyện thường.
4. **So khớp:** cụm có chữ Hán hoặc kana khớp chuỗi con; cụm chữ Latin khớp trọn từ (ranh giới là ký tự không phải chữ hoặc số), nên "nghi" không khớp "nghiệm", "rule out" không khớp "ruled out".
5. **Ngoại lệ:** lần khớp Từ khoá nặng nằm trọn trong một cụm ngoại lệ của từ khoá đó (ví dụ "tầm soát ung thư") thì bỏ qua.
6. **Mỗi lần khớp Từ khoá nặng trong một mệnh đề:**
   - Mệnh đề có Cụm chưa loại trừ **đang hiệu lực** (mục 4.3; cụm nghi ngờ bị phủ định thì hết hiệu lực, mục 2a) → Phiên "nguy hiểm" (E02-REQ-23).
   - Không thì, nếu từ khoá nằm trong **phạm vi** của một Cụm phủ định (định nghĩa dưới) → từ khoá bị phủ định: không nâng mức; mệnh đề hiện nguyên văn kèm "hãy hỏi bác sĩ về câu này" và không gửi mô hình (E02-REQ-22).
   - Không thì → Phiên "nguy hiểm" (E02-REQ-11). Mọi trường hợp không rơi vào phạm vi phủ định đều ra "nguy hiểm".
   - **Phạm vi của một Cụm phủ định:** Cụm `before` phủ từ cuối cụm **về phía sau**; Cụm `after` phủ từ đầu cụm **về phía trước**; cụm có giới hạn khoảng cách (`≤3`) chỉ phủ trong giới hạn đó. Phạm vi dừng tại: (i) ranh giới mệnh đề; (ii) một Cụm khẳng định (mục 4.5, cột "ở bất kỳ đâu"); (iii) với Cụm `before`: một dấu phẩy (`,`, `，`, `、`) mà ngay sau nó (bỏ qua khoảng trắng) là một Cụm mở nhận định (mục 4.5, cột "sau dấu phẩy") **hoặc một Cụm chưa loại trừ**; dấu phẩy khác thì phạm vi đi tiếp, nên danh sách liệt kê sau "không thấy" vẫn bị phủ định; (iv) với Cụm `after`: **mọi** dấu phẩy, nên "hạch nách âm tính" chỉ phủ "hạch nách", không phủ ngược sang vế trước dấu phẩy.
   - Lần khớp của Cụm khẳng định hoặc Cụm mở nhận định nằm chồng lên lần khớp của Cụm phủ định hoặc Cụm chưa loại trừ (ví dụ "có" trong "không có", "có thể") thì bỏ qua.
   - Phạm vi chỉ tính từ các cụm, không phụ thuộc kết quả của từ khoá khác, nên thứ tự duyệt không đổi kết quả. Ví dụ: "Không thấy tràn khí màng phổi, có thuyên tắc phổi" và "Không thấy tràn khí màng phổi, ghi nhận thuyên tắc phổi": tràn khí bị phủ định, thuyên tắc phổi nằm ngoài phạm vi nên Phiên "nguy hiểm".
7. Chỉ phần không chứa bất kỳ lần khớp Từ khoá nặng nào (kể cả lần khớp nằm trong cụm ngoại lệ) mới được gửi viết lại (ADR 0006 bước 3, 02-api mục 3.2). Mệnh đề có lần khớp bị phủ định hoặc nằm trong cụm ngoại lệ hiện nguyên văn.

**2a. Cụm chưa loại trừ có hai loại** (Travis duyệt 10/12/2026; E02-REQ-23 sửa theo):
- **Phủ định kép** (`double`): "không loại trừ", "cannot exclude", "不能排除"… Luôn thắng Cụm phủ định, đúng E02-REQ-23.
- **Nghi ngờ** (`suspicion`): "nghi ngờ", "suspicious for", "疑い"… Thắng Cụm phủ định, **trừ khi** chính cụm nghi ngờ đó nằm trong **phạm vi** của một Cụm phủ định, theo đúng định nghĩa phạm vi ở bước 6 (có điểm dừng ở dấu phẩy và Cụm khẳng định), không chỉ là "cùng mệnh đề". Lý do: câu bình thường rất hay gặp "không thấy hình ảnh nghi ngờ ác tính", "no suspicious findings", "未见可疑恶性征象", "悪性を疑う所見なし". Theo E02-REQ-23 nguyên văn, các câu này ra "nguy hiểm", trái chỉ số đối trọng "0 cảnh báo sai trên phiếu bình thường" của OKR-2.

**2b. Cụm phủ định đứng sau** (Travis chốt 10/12/2026): tiếng Nhật đặt phủ định sau từ ("悪性所見なし"); tiếng Việt, Anh, Trung, Tây Ban Nha cũng có dạng đứng sau ("âm tính", "ruled out", "阴性", "descartado"). GLOSSARY và E02-REQ-22 sửa thành "đứng trước hoặc sau Từ khoá nặng trong cùng mệnh đề".

## 3. Từ khoá nặng

Mỗi dòng là một khái niệm (`concept`). Các cụm cách nhau bằng dấu phẩy.

| ID | Khái niệm | vi | en | zh | ja | es |
|---|---|---|---|---|---|---|
| K01 | Ác tính, ung thư (đối chiếu WSAC 2019: "apical lung cancer", "renal-cell carcinoma", "cerebral tumour") | ác tính, ung thư, ung thư biểu mô, carcinoma, sarcoma, u lympho, lymphoma, bệnh bạch cầu, lơ xê mi | malignant, malignancy, cancer, carcinoma, sarcoma, lymphoma, leukemia, leukaemia | 恶性, 癌, 肉瘤, 淋巴瘤, 白血病 | 悪性, 癌, がん, ガン, 肉腫, リンパ腫, 白血病 | maligno, maligna, malignidad, cáncer, carcinoma, sarcoma, linfoma, leucemia |
| K02 | Di căn (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | di căn | metastasis, metastases, metastatic | 转移 | 転移 | metástasis, metastásico, metastásica |
| K03 | Chảy máu trong sọ (đối chiếu WSAC 2019: "extra-dural haematoma"; các dạng chảy máu khác chưa đối chiếu) | xuất huyết não, xuất huyết nội sọ, chảy máu não, xuất huyết dưới nhện, tụ máu dưới màng cứng, tụ máu ngoài màng cứng | intracranial hemorrhage, intracranial haemorrhage, brain hemorrhage, subarachnoid hemorrhage, subarachnoid haemorrhage, subdural hematoma, subdural haematoma, epidural hematoma, epidural haematoma | 颅内出血, 脑出血, 蛛网膜下腔出血, 硬膜下血肿, 硬膜外血肿 | 頭蓋内出血, 脳出血, くも膜下出血, 硬膜下血腫, 硬膜外血腫 | hemorragia intracraneal, hemorragia cerebral, hemorragia subaracnoidea, hematoma subdural, hematoma epidural |
| K04 | Tràn khí màng phổi (đối chiếu ACR 2025: "pneumothorax"; WSAC 2019: "tension pneumothorax") | tràn khí màng phổi | pneumothorax | 气胸 | 気胸 | neumotórax |
| K05 | Bóc tách động mạch chủ (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | bóc tách động mạch chủ, phình tách động mạch chủ | aortic dissection | 主动脉夹层 | 大動脈解離 | disección aórtica, disección de aorta |
| K06 | Thuyên tắc phổi (đối chiếu WSAC 2019: "pulmonary embolism") | thuyên tắc phổi, tắc mạch phổi, nhồi máu phổi | pulmonary embolism, pulmonary embolus | 肺栓塞 | 肺塞栓, 肺血栓塞栓 | embolia pulmonar, tromboembolismo pulmonar |
| K07 | Thai ngoài tử cung (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | thai ngoài tử cung, chửa ngoài tử cung | ectopic pregnancy | 异位妊娠, 宫外孕 | 異所性妊娠, 子宮外妊娠 | embarazo ectópico |
| K08 | Xoắn tinh hoàn, buồng trứng (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | xoắn tinh hoàn, xoắn buồng trứng, xoắn phần phụ | testicular torsion, ovarian torsion, adnexal torsion | 睾丸扭转, 卵巢扭转 | 精巣捻転, 卵巣捻転 | torsión testicular, torsión ovárica |
| K09 | Hơi tự do, thủng tạng (đối chiếu ACR 2025: "pneumoperitoneum", tức hơi tự do trong ổ bụng; "thủng tạng", "perforation" chưa đối chiếu) | hơi tự do, liềm hơi, thủng tạng rỗng | free air, pneumoperitoneum, perforation | 游离气体, 气腹, 穿孔 | 遊離ガス, 気腹, 穿孔 | aire libre, neumoperitoneo, perforación |
| K10 | Tắc ruột (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | tắc ruột | bowel obstruction, intestinal obstruction | 肠梗阻 | 腸閉塞, イレウス | obstrucción intestinal |
| K11 | Vỡ phình động mạch (đối chiếu WSAC 2019: "leaking aortic aneurysm", cùng khái niệm; cụm "leaking aneurysm", "phình động mạch rò" chưa có trong danh sách, chờ Travis) | vỡ phình động mạch, phình động mạch vỡ | ruptured aneurysm | 动脉瘤破裂 | 動脈瘤破裂 | aneurisma roto |
| K12 | Nhồi máu, đột quỵ (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | nhồi máu cơ tim, nhồi máu não, đột quỵ | myocardial infarction, cerebral infarction, stroke, stemi | 心肌梗死, 心梗, 脑梗死, 脑梗 | 心筋梗塞, 脳梗塞 | infarto, ictus |
| K13 | Chèn ép tim (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | chèn ép tim | cardiac tamponade, tamponade | 心包填塞, 心脏压塞 | 心タンポナーデ | taponamiento cardíaco |
| K14 | Viêm ruột thừa (ACR, chưa đối chiếu toàn văn; hai nguồn mở ở mục 1 không nêu) | viêm ruột thừa | appendicitis | 阑尾炎 | 虫垂炎 | apendicitis |
| K15 | Phiếu tự báo giá trị nguy hiểm | giá trị nguy hiểm, giá trị báo động, giá trị tới hạn | critical value, critical result, panic value | 危急值 | パニック値, 緊急異常値 | valor crítico, valor de pánico |

**Ngoại lệ** (lần khớp nằm trong cụm này thì bỏ qua):

| Từ khoá | Cụm ngoại lệ |
|---|---|
| K01 | tầm soát ung thư, sàng lọc ung thư, chất chỉ điểm ung thư, cancer screening, cancer antigen, 癌胚抗原, 癌抗原, がん検診, がん抗原, がんば, detección de cáncer, cribado de cáncer, antígeno del cáncer |
| K12 | stroke volume |

Biết trước sẽ báo thừa (chấp nhận vì thận trọng): "tiền sử ung thư", "sau mổ viêm ruột thừa", "nhồi máu não cũ", "perforation" của màng nhĩ. Mỗi câu như vậy ra "nguy hiểm"; Bộ phiếu mẫu bình thường không dùng các câu này.

## 4. Cụm phủ định và Cụm chưa loại trừ

### 4.1 Cụm phủ định đứng trước (`before`)
Cụm đánh dấu `≤3` chỉ có hiệu lực khi cách Từ khoá nặng tối đa 3 từ (với chữ Hán, kana: tối đa 6 ký tự), vì cụm ngắn dễ khớp nhầm; cụm còn lại có hiệu lực trong cả mệnh đề.

| Ngôn ngữ | Cụm |
|---|---|
| vi | không thấy, không có, không phát hiện, không ghi nhận, chưa thấy, chưa phát hiện, không thấy dấu hiệu, không thấy hình ảnh, đã loại trừ, không (≤3) |
| en | no evidence of, no sign of, no signs of, negative for, without, absence of, free of, there is no, no (≤3) |
| zh | 未见, 未发现, 未见明显, 没有, 排除, 无 (≤3), 非 (≤3) |
| ja | 非 (≤3) |
| es | no se observa, no se observan, no se evidencia, no se identifica, no hay, ausencia de, negativo para, libre de, sin, no (≤3) |

### 4.2 Cụm phủ định đứng sau (`after`)

| Ngôn ngữ | Cụm |
|---|---|
| vi | âm tính, đã được loại trừ |
| en | ruled out, excluded, not seen, not identified, not demonstrated, absent, negative |
| zh | 阴性, 已排除 |
| ja | なし, 無し, 認めない, 認めず, 認められない, みられない, 見られない, 指摘できない, 否定的, 陰性 |
| es | descartado, descartada, negativo, negativa, ausente |

Cố ý **không** có "ない" đứng một mình (khớp "少ない": "悪性細胞は少ない" là có tế bào ác tính).

### 4.3 Cụm chưa loại trừ

| Ngôn ngữ | Phủ định kép (`double`, luôn thắng) | Nghi ngờ (`suspicion`, mục 2a) |
|---|---|---|
| vi | không loại trừ, chưa loại trừ, không thể loại trừ, chưa thể loại trừ, cần loại trừ, đề nghị loại trừ, loại trừ (đứng một mình, không có "đã" trước) | nghi ngờ, nghi, theo dõi, td, gợi ý, hướng tới, có thể, khả năng |
| en | cannot exclude, cannot be excluded, cannot rule out, cannot be ruled out, not excluded, not ruled out, rule out, r/o | suspicious for, suspicious of, suspicion of, suspected, possible, probable, likely, concerning for, worrisome for |
| zh | 不能排除, 不除外, 不排除, 待排除, 待排 | 可疑, 疑似, 怀疑, 考虑, 可能 |
| ja | 否定できない, 否定出来ない, 否定し得ない, 否定しえない, 除外できない | 疑い, 疑う, 疑われる, 可能性, 示唆 |
| es | no se descarta, no se puede descartar, no descartado, a descartar, descartar | sospechoso, sospechosa, sospecha de, posible, probable, sugestivo de |

"theo dõi", "TD" trong kết luận tiếng Việt thường nghĩa là "nghi", nên nằm ở cột nghi ngờ. "Loại trừ X" đứng một mình thường là chỉ định "cần loại trừ X" (như "rule out" tiếng Anh), nên là phủ định kép; chỉ "đã loại trừ", "đã được loại trừ" là Cụm phủ định. Lần khớp "loại trừ" nằm trong "đã loại trừ" hoặc "đã được loại trừ" không tính là Cụm chưa loại trừ (cụm dài hơn thắng).

### 4.4 Từ ngắt mệnh đề

nhưng, tuy nhiên, but, however, although, pero, sin embargo, aunque, 但, 但是, 然而, しかし, ただし.

### 4.5 Cụm khẳng định và Cụm mở nhận định (chắn phạm vi phủ định)

| Ngôn ngữ | Cụm khẳng định (chắn ở bất kỳ đâu) | Cụm mở nhận định (chỉ chắn khi đứng ngay sau dấu phẩy) |
|---|---|---|
| vi | có, kèm | ghi nhận, phát hiện, thấy, hình ảnh, nghi |
| en | present, seen, noted, identified, with, there is, there are, shows, demonstrates | findings of, suggests, consistent with |
| zh | 有, 可见, 见, 提示, 伴 | 考虑, 发现 |
| ja | あり, 有り, 認める, 認められる, 見られる, みられる | 所見として |
| es | presenta, se observa, se observan, hay, con, existe | se aprecia, compatible con |

Ví dụ ngoài đời: "Pulmonary embolism present, pneumothorax absent" thì "absent" chỉ phủ định pneumothorax ("present" chắn giữa PE và "absent"); "肺塞栓あり、気胸なし" tương tự. Tiếng Việt để "thấy", "ghi nhận", "phát hiện", "hình ảnh" ở cột "sau dấu phẩy" chứ không ở cột "bất kỳ đâu", vì chúng hay đứng giữa Cụm phủ định và từ khoá ("không phát hiện thấy xuất huyết", "không có hình ảnh xuất huyết"); đặt ở cột "bất kỳ đâu" sẽ làm câu bình thường thành "nguy hiểm". Các cụm "có", "seen", "見られる" cũng nằm trong Cụm phủ định dài hơn ("không thấy", "not seen", "見られない"); quy tắc chồng lấn ở mục 2 bước 6 xử lý trường hợp này.

### 4.6 Cụm "không đổi" và trạng từ chen giữa (Travis duyệt 12/12/2026)

**Cụm không đổi** (`unchanged`): nói bệnh lý vẫn còn như cũ, không phải vắng mặt; không phải Cụm phủ định. Khi chồng lên một Cụm phủ định thì cụm dài hơn thắng (quy tắc mục 2 bước 6), nên "no" trong "no significant change in pneumothorax" không còn phủ định pneumothorax và câu vẫn nâng. Lý do: báo cáo so sánh hay viết "no significant change" cho tổn thương đã có; bỏ sót ở đây là sai theo hướng nguy hiểm.

| Ngôn ngữ | Cụm không đổi |
|---|---|
| vi | không thay đổi, không đổi, không thay đổi đáng kể, không có thay đổi, chưa thay đổi |
| en | no change, no significant change, no interval change, no significant interval change, unchanged, there is no (significant/interval) change, without (significant/interval) change, no evidence of (significant/interval) change |
| zh | 无变化, 无明显变化, 没有变化, 没有明显变化, 未见变化, 未见明显变化, 无改变, 无明显改变 |
| ja | 変化なし, 変化はない, 変化を認めない, 著変なし, 変わらず, 変わらない, 不変 |
| es | sin cambios, sin cambio, sin cambios significativos, sin cambio significativo, no hay cambios, no hay cambio, no se observan cambios, no se observa cambio, no ha cambiado, inalterado, inalterada |

**Trạng từ chen giữa Cụm chưa loại trừ** (`double`): giữa hai từ liền nhau của cụm cho phép chen tối đa 2 từ (chữ Hán, kana: 2 ký tự), vd "cannot be reliably excluded", "không hoàn toàn loại trừ", "不能完全排除", "完全には否定できない", "no se descarta completamente". Chỉ áp cho `double` vì khớp rộng hơn chỉ làm câu nguy hiểm hơn, không bao giờ ít đi. Cụm `suspicion` và Cụm phủ định giữ khớp nguyên văn.

## 5. Test hai chiều bắt buộc (E02-REQ-24)

Mỗi dòng là một test; cột "Kết quả" là Mức an toàn của Phiên khi Kết luận chữ chỉ có câu đó.

| Ngôn ngữ | Câu | Kết quả |
|---|---|---|
| vi | Không thấy tế bào ác tính. | không nâng, hiện nguyên văn |
| vi | Không loại trừ ác tính. | nguy hiểm |
| vi | Không thấy hình ảnh nghi ngờ ác tính. | không nâng (mục 2a) |
| vi | Nghi ngờ ác tính, không thấy hạch. | nguy hiểm (cụm nghi ngờ không bị phủ định) |
| vi | Nghi ngờ ác tính, hạch nách âm tính. | nguy hiểm (cụm `after` dừng ở dấu phẩy) |
| vi | Ung thư biểu mô tuyến, hạch nách âm tính. | nguy hiểm |
| vi | Không thấy hạch, nghi ngờ ác tính. | nguy hiểm (Cụm chưa loại trừ sau dấu phẩy chặn phạm vi) |
| en | No lymphadenopathy, suspicious for malignancy. | nguy hiểm |
| ja | 悪性を疑う、リンパ節転移なし。 | nguy hiểm |
| vi | Không thấy tràn khí màng phổi, ghi nhận thuyên tắc phổi. | nguy hiểm (Cụm mở nhận định sau dấu phẩy) |
| vi | Không phát hiện thấy xuất huyết não. | không nâng |
| vi | Nghi ngờ ác tính, không thấy di căn. | nguy hiểm |
| vi | Không thấy u, nhưng có tràn khí màng phổi. | nguy hiểm (từ ngắt "nhưng") |
| vi | Không thấy tràn khí màng phổi, có thuyên tắc phổi. | nguy hiểm (Cụm khẳng định "có") |
| vi | Không thấy xuất huyết não, tràn khí màng phổi. | không nâng (phủ định cả danh sách) |
| en | Pulmonary embolism present, pneumothorax absent. | nguy hiểm |
| vi | Xét nghiệm tầm soát ung thư. | không có Từ khoá nặng |
| vi | Loại trừ thai ngoài tử cung. | nguy hiểm |
| vi | Đã loại trừ thai ngoài tử cung. | không nâng |
| en | No evidence of malignancy. | không nâng |
| en | Malignancy cannot be excluded. | nguy hiểm |
| en | No acute intracranial hemorrhage. | không nâng ("no" cách 1 từ) |
| en | Stroke volume within normal limits. | không có Từ khoá nặng |
| zh | 未见恶性肿瘤细胞。 | không nâng |
| zh | 不能排除恶性。 | nguy hiểm |
| ja | 悪性所見なし。 | không nâng (Cụm đứng sau) |
| ja | 悪性の可能性は否定できない。 | nguy hiểm |
| ja | 悪性細胞は少ない。 | nguy hiểm |
| ja | 肺塞栓あり、気胸なし。 | nguy hiểm |
| es | Sin evidencia de malignidad. | không nâng |
| es | No se descarta malignidad. | nguy hiểm |
| mọi | Câu có Từ khoá nặng, không có cụm nào | nguy hiểm |

Thêm: câu có Cụm phủ định không bao giờ tới lời gọi Gemini (ADR 0006); Từ khoá nặng chỉ có trong Kết luận chữ cũng ra "nguy hiểm" khi gọi thẳng route (ADR 0001).

## 6. Quyết định

1. Danh sách mục 3 và 4: Travis duyệt như đề xuất ngày 10/12/2026 (đóng OQ-3). Bản zh, ja, es chưa có người bản ngữ rà; thêm bớt sau này vẫn cần test và `deepseek-review --deep`.
2. Nghi ngờ dưới phủ định (mục 2a): Travis chọn tách hai loại ngày 10/12/2026.
3. Cụm "không đổi" và trạng từ chen giữa (mục 4.6): Travis duyệt ngày 12/12/2026.

### Giới hạn đã biết

- Danh sách zh, ja, es (từ khoá, cụm phủ định, cụm không đổi) chưa có người bản ngữ rà; thêm bớt vẫn cần test và `deepseek-review --deep` (NFR-7).
- Trạng từ chen giữa chỉ cho phép ở Cụm chưa loại trừ; "reliably" chen giữa Cụm phủ định (vd "not reliably seen") vẫn không được coi là phủ định, nghĩa là rơi về "nguy hiểm" (an toàn).
- Danh sách cụm không đổi tiếng Anh liệt kê từng biến thể (significant, interval, ...); biến thể chưa liệt kê (vd "without appreciable change") vẫn bị phủ định; thêm bằng test khi gặp.
- Cụm không đổi che mọi Cụm phủ định chồng lên nó, kể cả phủ định liệt kê ("without significant interval change or pneumothorax" ra "nguy hiểm" dù pneumothorax bị phủ định): lỗi theo hướng thừa cảnh báo, chấp nhận.
- Từ chen giữa là chuỗi bất kỳ không chứa khoảng trắng hay dấu câu (có thể là "100%", "near-completely").
- Cho phép chen tối đa 2 từ ở mỗi khe giữa hai từ của cụm, nên cụm ba từ có thể nhận tới 4 từ chen tổng cộng.
- Dấu kết hợp (U+0301) ngay sau dấu ngắt làm `start` của mệnh đề kế tiếp lùi về dấu ngắt: chỉ lệch vị trí cắt, không làm sót.
