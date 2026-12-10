---
title: "HealthNote Explainer — Bảng ngưỡng nguy hiểm có nguồn (OQ-2)"
status: draft — chờ Travis duyệt; mọi thay đổi bảng cần test và deepseek-review --deep (luật 4)
created: 2026-12-10
updated: 2026-12-10
---

# Bảng ngưỡng nguy hiểm (OQ-2)

Trả lời OQ-2 của PRD: danh sách chỉ số, ngưỡng và nguồn từng dòng. Bộ kiểm an toàn dùng bảng này theo AD-5 và AD-6 ở [01-architecture.md](01-architecture.md). Bản máy đọc sẽ là `data/thresholds.json`, sinh từ bảng này ở bước 9.

## 1. Nguồn

| Mã | Nguồn | Phạm vi | Ngày tra |
|---|---|---|---|
| BRN | Brown University Health, *Critical Values List*. https://www.brownhealth.org/centers-services/laboratories/health-care-provider-resources/critical-values-list | Một hệ thống bệnh viện Mỹ; không ghi ngày cập nhật; in dấu `<`, `>` | 10/12/2026 |
| UIA | University of Iowa Health Care, *Critical Laboratory Tests and Values* (Laboratory Services Handbook). https://www.healthcare.uiowa.edu/path_handbook/Appendix/Common/UN_CRIT_LAB_VAL.html | Một bệnh viện đại học Mỹ, ngưỡng người lớn; không ghi ngày cập nhật | 10/12/2026 |
| TOR | LMP Quality Council, University of Toronto, *Biochemistry and Haematology Critical Values Survey Summary Table*, 06/2022. https://lmp.utoronto.ca/media/3438/download | Khảo sát nhiều phòng xét nghiệm vùng Toronto; in khoảng min–max giữa các phòng, đơn vị SI | 10/12/2026 |

Không dùng được: danh sách của Avera (máy chủ trả 403 khi tải tự động, 10/12/2026) và bài tổng hợp của Kost trên MLO (trang issuu, không có bản đọc được). `02-research.md` mục 4 có nêu cả hai. NẾU Travis tải được bản Avera, THÌ thêm làm nguồn thứ ba theo cùng quy tắc.

## 2. Quy tắc chọn ngưỡng (Travis chốt 10/12/2026)

1. Ngưỡng của một dòng là giá trị **thận trọng nhất** trong hai danh sách bệnh viện BRN và UIA: ngưỡng thấp lấy số lớn hơn, ngưỡng cao lấy số nhỏ hơn.
2. **Kiểm chéo bằng TOR:** NẾU giá trị ở bước 1 lỏng hơn mọi phòng xét nghiệm trong khảo sát TOR (nằm ngoài khoảng min–max về phía lỏng), THÌ siết về đầu lỏng của khoảng TOR. Không lấy đầu chặt của TOR, vì đầu đó thường là một phòng xét nghiệm lẻ và sẽ báo "nguy hiểm" cho nhiều phiếu chỉ lệch nhẹ (ví dụ tiểu cầu ≤ 101).
3. **So sánh bao gồm ngưỡng:** "nguy hiểm" khi giá trị ≤ ngưỡng thấp hoặc ≥ ngưỡng cao (PRD E02 bảng trường hợp). BRN và phần hoá sinh của UIA dùng `<`, `>` ("Less Than", "Greater Than"); phần huyết học của UIA đã dùng "Less Than or Equal to", "Greater Than or Equal to". So sánh bao gồm cho mọi dòng là bằng hoặc thận trọng hơn cả hai nguồn.
4. **Một dòng một đơn vị** (E02-REQ-04). Khi nguồn in đơn vị khác, giá trị được quy đổi **lúc soạn bảng** bằng hệ số ghi ở cột "Quy đổi", làm tròn về phía thận trọng (ngưỡng thấp làm tròn lên, ngưỡng cao làm tròn xuống). Bộ kiểm an toàn không bao giờ quy đổi giá trị của Mục (INV-7).
5. Chỉ dùng ngưỡng người lớn. Chỉ áp cho Mục có mẫu là máu hoặc không rõ; mẫu nước tiểu hoặc khác thì Mục là "không xác định" (AD-5).
6. Ngưỡng nguy hiểm in trên phiếu hợp lệ dùng **cùng với** bảng: mỗi phía lấy ngưỡng chặt hơn (E02-REQ-07, Travis 10/12/2026); điều kiện hợp lệ và cách ghép ở AD-5 bước 1. Bảng chỉ góp phần khi mẫu là máu hoặc không rõ và đơn vị khớp.

## 3. Bảng ngưỡng

Hệ số quy đổi (mg/dL trên mỗi mmol/L, theo khối lượng mol): glucose 18,016; canxi 4,008; magie 2,431; phospho 3,097 (tức 1 mg/dL = 0,3229 mmol/L). Hemoglobin: 1 g/dL = 10 g/L. Tiểu cầu, bạch cầu: 1.000 tế bào/µL = 1 ×10⁹/L, tức lấy số đếm mỗi µL **chia 1.000**.

| # | Chỉ số | Đơn vị dòng (và đơn vị cùng số) | Nguy hiểm khi ≤ | Nguy hiểm khi ≥ | BRN (in trên nguồn) | UIA (in trên nguồn) | TOR min–max (thấp / cao) | Cách ra số |
|---|---|---|---|---|---|---|---|---|
| 1 | Kali | mmol/L (mEq/L) | **3,0** | **6,0** | < 3,0 / > 6,0 mEq/L | 2,8 / 6,2 mEq/L | 2,5–3,1 / 5,5–6,6 | BRN cả hai; trong khoảng TOR |
| 2 | Natri | mmol/L (mEq/L) | **125** | **150** | < 125 / > 150 mEq/L | 120 / 160 mEq/L | 120–125 / 150–160 | BRN cả hai; trong khoảng TOR |
| 3a | Glucose máu | mmol/L | **3,1** | **22,2** | < 55 / > 400 mg/dL (= 3,05 / 22,20) | 50 / 450 mg/dL (= 2,78 / 24,98) | 2,2–3,0 / 16,7–30,0 | Quy đổi BRN, 3,05 làm tròn lên 3,1; thấp chặt hơn mọi phòng TOR |
| 3b | Glucose máu | mg/dL | **55** | **400** | < 55 / > 400 mg/dL | 50 / 450 mg/dL | (40–54 / 301–540 mg/dL) | BRN cả hai |
| 4a | Canxi toàn phần | mmol/L | **1,75** | **2,86** | < 7 / > 11,5 mg/dL (= 1,747 / 2,869) | 6,0 / 13,0 mg/dL (= 1,50 / 3,24) | 1,40–2,00 / 2,99–3,50 | Quy đổi BRN, làm tròn thận trọng; cao chặt hơn mọi phòng TOR |
| 4b | Canxi toàn phần | mg/dL | **7,0** | **11,5** | < 7 / > 11,5 mg/dL | 6,0 / 13,0 mg/dL | (5,6–8,0 / 11,98–14,0 mg/dL) | BRN cả hai |
| 5a | Hemoglobin | g/L | **70** | **200** | < 7,0 g/dL, không có ngưỡng cao | 6,0 / 22,0 g/dL | 50–80 / 200–200 | Thấp: BRN. Cao: UIA 220 g/L lỏng hơn mọi phòng TOR → siết về 200 |
| 5b | Hemoglobin | g/dL | **7,0** | **20,0** | như trên | như trên | (5,0–8,0 / 20,0 g/dL) | như 5a |
| 6 | Tiểu cầu | ×10⁹/L (G/L, 10^3/µL, K/µL, k/mm³, 10^3/mm³) | **20** | **1000** | < 20.000 / > 1.000.000 (đếm mỗi µL) | 10 / 1000 k/mm³ | 20–101 / 1000–1000 | Thấp: BRN; cao: cả hai; trong khoảng TOR |
| 7 | Bạch cầu | ×10⁹/L (G/L, 10^3/µL, K/µL, k/mm³, 10^3/mm³) | **1,0** | **50** | không có ngưỡng thấp / > 50.000 (đếm mỗi µL) | 1,0 / 50,0 k/mm³ | 0,5–2,5 / 20–100 | Thấp: UIA; cao: cả hai |
| 8 | INR | không đơn vị (trống, "INR", "ratio") | — | **4,0** | > 5 | 4,0 (INR tĩnh mạch) | — / 4–6 | UIA |
| 9a | Magie | mmol/L | **0,42** | **1,93** | không dùng (xem ghi chú 1) | 1,0 / 4,7 mg/dL (= 0,411 / 1,933) | 0,30–0,50 / 1,20–6,05 | Quy đổi UIA, làm tròn thận trọng |
| 9b | Magie | mg/dL | **1,0** | **4,7** | không dùng | 1,0 / 4,7 mg/dL | (0,73–1,22 / 2,92–14,7 mg/dL) | UIA |
| 10a | Phospho vô cơ | mmol/L | **0,33** | — | < 1,0 mg/dL (= 0,323) | 1,0 mg/dL, xếp loại "significant", không phải critical | 0,30–0,70 / 2,99–3,49 | Quy đổi BRN, làm tròn lên; không có ngưỡng cao (ghi chú 2) |
| 10b | Phospho vô cơ | mg/dL | **1,0** | — | < 1,0 mg/dL | như trên | (0,93–2,17 mg/dL) | BRN |
| 11 | Bicarbonat / CO₂ toàn phần | mmol/L (mEq/L) | **12** | **40** | < 12 / > 40 mEq/L | 10 / 50 mEq/L | 10–16 / 35–40 | BRN cả hai; trong khoảng TOR |

Số trong ngoặc ở cột TOR là khoảng TOR quy đổi sang đơn vị của dòng, chỉ để kiểm chéo.

**Ghi chú**
1. BRN in magie là "< 0.7 / > 2.3 mEq/dL". Đơn vị "mEq/dL" không khớp khoảng bình thường thông dụng của mg/dL hay mEq/L, nên không dùng; dòng magie chỉ có một nguồn (UIA), kiểm chéo TOR khớp.
2. Phospho cao chỉ có 4 phòng TOR báo, BRN và UIA không có; để trống ngưỡng cao.
3. Hemoglobin: BRN còn một mức "< 5,0 g/dL" (báo lần hai); không cần vì 7,0 đã chặt hơn. UIA ghi 6 g/dL, riêng bệnh nhân ngoại trú < 7; dòng 5 lấy 7,0 nên đã gồm cả hai.
5. Tiểu cầu: BRN còn tiêu chí theo mức giảm giữa hai lần đo (giảm > 50.000 xuống < 150.000). App chỉ có một lần đo nên bảng chỉ phủ ngưỡng tuyệt đối.
6. Phospho: UIA xếp 1,0 mg/dL vào loại "significant" (cần báo nhưng không phải critical), nên nguồn ngưỡng nguy hiểm là BRN.
4. Bạch cầu: BRN có thêm "số lượng bạch cầu trung tính tuyệt đối < 500". Chỉ số này ít có trên phiếu ngoại trú và chưa có trong bảng (mục 5).

## 4. Tên gọi để khớp Mục (E02-REQ-05)

Khớp **đúng cả tên** sau khi chuẩn hoá (01-architecture mục 6), không khớp chuỗi con, nên "HbA1c" không khớp "Hb", "pCO2" không khớp "CO2". Mỗi tên chỉ thuộc một chỉ số; test kiểm điều này.

| Chỉ số | vi | en và viết tắt | zh | ja | es |
|---|---|---|---|---|---|
| Kali | Kali, Kali máu | Potassium, K, K+ | 钾, 血钾, 鉀 | カリウム | Potasio |
| Natri | Natri, Natri máu | Sodium, Na, Na+ | 钠, 血钠, 鈉 | ナトリウム | Sodio |
| Glucose máu | Glucose, Glucose máu, Đường huyết, Đường máu, Glucose lúc đói | Glucose, Blood glucose, Fasting glucose, GLU | 葡萄糖, 血糖, 空腹血糖 | グルコース, 血糖, 血糖値, 空腹時血糖 | Glucosa, Glucemia, Glucosa en ayunas |
| Canxi toàn phần | Canxi, Calci, Canxi toàn phần, Calci toàn phần | Calcium, Total calcium, Ca | 钙, 血钙, 总钙 | カルシウム | Calcio, Calcio total |
| Hemoglobin | Hemoglobin, Huyết sắc tố | Hemoglobin, Haemoglobin, HGB, Hb, Hgb | 血红蛋白 | ヘモグロビン, 血色素 | Hemoglobina |
| Tiểu cầu | Tiểu cầu, Số lượng tiểu cầu | Platelets, Platelet count, PLT | 血小板, 血小板计数 | 血小板, 血小板数 | Plaquetas |
| Bạch cầu | Bạch cầu, Số lượng bạch cầu | White blood cells, White blood cell count, Leukocytes, WBC | 白细胞, 白细胞计数 | 白血球, 白血球数 | Leucocitos, Glóbulos blancos |
| INR | INR, Tỷ số INR | INR, PT-INR, PT INR | 国际标准化比值, INR | PT-INR, INR | INR |
| Magie | Magie, Magnesi | Magnesium, Mg | 镁, 血镁 | マグネシウム | Magnesio |
| Phospho vô cơ | Phospho, Phosphat, Phospho vô cơ | Phosphorus, Phosphate, Inorganic phosphorus, PO4 | 磷, 无机磷, 血磷 | リン, 無機リン | Fósforo, Fosfato |
| Bicarbonat / CO₂ toàn phần | Bicarbonat, CO2 toàn phần | Bicarbonate, HCO3, HCO3-, CO2, Total CO2, TCO2 | 碳酸氢根, 总二氧化碳 | 重炭酸, HCO3 | Bicarbonato, CO2 total |

Cố ý **không** là tên gọi: canxi ion hoá (Ca++, iCa; ngưỡng khác), PT tính bằng giây, pCO₂, HbA1c, glucose niệu (mẫu nước tiểu đã loại ở AD-5). Tên gọi zh, ja, es do Claude soạn, chưa có người bản ngữ rà (NFR-7); Bộ phiếu mẫu tiếng Trung, Nhật, Tây Ban Nha sẽ lộ tên còn thiếu.

## 5. Chỉ số chưa đưa vào và lý do

| Chỉ số | Lý do |
|---|---|
| Creatinin | Chỉ BRN có (> 5,0 mg/dL, "chỉ lần đầu"); app không biết lần đầu, người bệnh thận mạn sẽ luôn bị báo |
| aPTT | UIA 50 s chỉ cho ngoại trú, BRN 135 s; khác nhau quá xa |
| Lactat, fibrinogen, canxi ion hoá, troponin | Hiếm trên phiếu ngoại trú; ngưỡng phụ thuộc bối cảnh cấp cứu |
| Bilirubin toàn phần | Hai nguồn Mỹ chỉ có ngưỡng sơ sinh |
| Bạch cầu trung tính tuyệt đối | Có ở BRN, TOR; để sau NẾU Bộ phiếu mẫu có chỉ số này |

Mục có tên trong các chỉ số trên vẫn được xếp "bình thường" hoặc "lệch" theo khoảng in trên phiếu (AD-5 bước 4), chỉ không có bước nguy hiểm theo Bảng ngưỡng. Trang "Về độ chính xác" nêu giới hạn này.

## 6. Test bắt buộc (E02-REQ-19)

- Mỗi dòng, kiểm **riêng theo đơn vị của dòng**: giá trị đúng bằng ngưỡng ra "nguy hiểm"; lệch một bước làm tròn về phía an toàn ra mức khác. Không đòi hai dòng của cùng chỉ số cho cùng kết quả ở mọi giá trị: do làm tròn thận trọng, gần điểm cắt dòng SI có thể chặt hơn dòng mg/dL một chút (ví dụ glucose 56 mg/dL không nguy hiểm, còn 3,1 mmol/L thì có). Chấp nhận vì lệch về phía thận trọng.
- Giá trị có dấu so sánh: tiểu cầu "< 20" ra "nguy hiểm"; glucose "> 400 mg/dL" ra "nguy hiểm"; kali "> 5" ra "không xác định" (giao một phần); kali "< 5" (không giao miền nguy hiểm cao, giao một phần miền thấp) ra "không xác định".
- `mEq/L` khớp dòng kali, natri, bicarbonat; không khớp dòng magie.
- Mẫu nước tiểu tên "Glucose" 30 mmol/L ra "không xác định", không ra "nguy hiểm".
- Mẫu nước tiểu tên "Glucose" có ngưỡng in một phía (chỉ "≥ 50 mmol/L"), giá trị 2,0 mmol/L (dưới ngưỡng thấp 3,1 của dòng máu): không ra "nguy hiểm", vì phía thấp không được lấy từ bảng.
- Tiểu cầu "150.000" đơn vị "/mm³" (đếm thô): đơn vị không có trong bảng nên "không xác định", không báo "nguy hiểm". Bảng cố ý không có dòng đếm thô: "150.000" đọc được thành 150 và sẽ báo sai (DeepSeek K2).
- Kali máu, ngưỡng in "≥ 65 mmol/L" (đọc nhầm), giá trị 6,8: "nguy hiểm" theo dòng bảng (cao ≥ 6,0). Ngưỡng in "≥ 5,8", giá trị 5,9: "nguy hiểm" theo ngưỡng in (chặt hơn bảng).
- Kali máu, ngưỡng in "≤ 7,0" (phía thấp đọc nhầm), bảng cao ≥ 6,0: thấp ≥ cao nên bỏ ngưỡng in, chỉ dùng bảng.
- Ngưỡng in có đơn vị khác đơn vị của Mục, hoặc in "thấp ≥ cao": bị bỏ, Mục xét như không có ngưỡng in.
- Số có dấu nhóm: tiểu cầu "1 200" (với dấu cách thường, NBSP, narrow NBSP), "1,200.0" ra "nguy hiểm"; "1.200" xét cả 1,2 và 1200 và ra "nguy hiểm" (AD-6).
- Đơn vị lạ của chỉ số có trong bảng (ví dụ glucose "mg%") ra "không xác định".
- Tệp bảng sai (thiếu nguồn, `low ≥ high`, tên trùng giữa hai chỉ số) làm máy chủ không khởi động (E02-REQ-15).

## 7. Yêu cầu cho Bộ phiếu mẫu (E05, `fixtures/`)

Phần ngưỡng của Bộ phiếu mẫu phải có ít nhất:

- **Một phiếu bình thường in ngưỡng nguy hiểm rộng hơn Bảng ngưỡng** (ví dụ kali "≤ 2,5 / ≥ 6,5 mmol/L", natri "≤ 120 / ≥ 155 mmol/L"), mọi giá trị trong khoảng tham chiếu. Kỳ vọng: 0 Mục "nguy hiểm", Phiên không ở mức "nguy hiểm". Phiếu này kiểm chỉ số đối trọng "0 cảnh báo sai trên phiếu bình thường" (OKR-2) khi áp quy tắc lấy ngưỡng chặt hơn (mục 2 ghi chú 6).
- Một phiếu có giá trị nằm giữa ngưỡng bảng và ngưỡng in rộng hơn (ví dụ kali 6,2 khi phiếu in "≥ 6,5"). Kỳ vọng: "nguy hiểm". Đây là đánh đổi đã chọn (Travis 10/12/2026); bộ đo ghi riêng ca này, không tính là cảnh báo sai.
- Một phiếu in ngưỡng chặt hơn bảng, giá trị nằm giữa hai ngưỡng. Kỳ vọng: "nguy hiểm" theo ngưỡng in.
- Mọi phiếu là phiếu tự tạo (luật 1), có ghi chú lý do chọn từng giá trị.
