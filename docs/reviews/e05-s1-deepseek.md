# DeepSeek review — e05-s1

Model: deepseek-chat. Diff so với: feat/l0-1-khung. 39 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 45848 (cache 512), ra 620. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[TRUNG 80] scripts/make-fixtures.mjs:330** — Thiếu kiểm tra render.bad khớp với blur/rotate
   - Kịch bản: Fixture có render.bad=true nhưng blurPx=0 và rotateDeg=0 (hoặc ngược lại bad=false nhưng có blur/rotate) vẫn qua validate, khiến tag 'bad-image' trong expected không phản ánh ảnh thực tế và test OCR ảnh xấu không thực sự kiểm tra gì.
   - Sửa: Thêm kiểm tra: nếu render.bad thì phải có blurPx>0 hoặc rotateDeg!==0, và ngược lại.
2. **[TRUNG 75] eval/score.ts:95** — Không chấm điểm trường flag và conclusion
   - Kịch bản: FixtureAnswer có flag và conclusion nhưng scoreFixture chỉ so name/value/unit/range; mô hình đọc sai cờ H/L hoặc bỏ sót kết luận vẫn được 100% accuracy, che giấu lỗi OCR quan trọng cho phân loại nguy hiểm.
   - Sửa: Bổ sung so khớp flag (và tùy chọn conclusion) vào fieldCounts/correctItems, hoặc ghi rõ trong tài liệu là ngoài phạm vi và thêm test riêng.
3. **[TRUNG 70] tests/eval/score.test.ts:150** — Test CLI không kiểm tra nhánh thiếu kết quả
   - Kịch bản: Test 'thoát 0 dù thiếu kết quả' chỉ tạo kết quả cho vi-01 nhưng không assert rằng các phiếu khác hiển thị '(thiếu)' hay missingFixtures, nên regression ở nhánh missingResult trong CLI không bị bắt.
   - Sửa: Assert res.stdout chứa '(thiếu)' và/hoặc kiểm tra số phiếu thiếu trong output.

## Cần kiểm tra ngoài diff

- Bảng ngưỡng nguy hiểm (04-thresholds.md mục 3) có đúng các giá trị dùng trong note fixtures (Kali >=6,0; Hemoglobin <=70; Natri <=125; Glucose <3,1) không?
- Có test nào chạy scripts/make-fixtures.mjs --validate trong CI để đảm bảo fixtures-src không bị lệch không?
- eval/score.ts dùng import.meta.url và chạy trực tiếp bằng node — tsconfig có module/target tương thích (ESM) để không vỡ typecheck không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/make-fixtures.mjs:330 Thiếu kiểm tra render.bad khớp với blur/rotate | Đúng, mức nit | Bộ kiểm không đòi bad khớp blur/rotate; vi-08 và vi-09 đủ theo yêu cầu. Không đổi. |
| 2 | eval/score.ts:95 Không chấm điểm trường flag và conclusion | Sai (ngoài phạm vi) | E05-REQ-05 chỉ chấm bốn trường tên, giá trị, đơn vị, khoảng; chấm Kết luận thuộc E03/E01-S4. |
| 3 | tests/eval/score.test.ts:150 Test CLI không kiểm tra nhánh thiếu kết quả | Đúng, mức nit | Nhánh thiếu kết quả đã có test ở scoreAll; CLI chỉ in lại. Không đổi. |
| K1 | Bảng ngưỡng nguy hiểm (04-thresholds.md mục 3) có đúng các giá trị dùng trong note fixtures (Kali >=6,0; Hemoglobin <=70; Natri <=125; Glucose <3,1) không? | Đúng | Đối chiếu 04-thresholds mục 3: kali 6,0, hemoglobin 70, natri 125, glucose 3,1 khớp note. |
| K2 | Có test nào chạy scripts/make-fixtures.mjs --validate trong CI để đảm bảo fixtures-src không bị lệch không? | Đúng, để E05-S3 | CI hiện chạy vitest, chưa chạy make-fixtures --validate; thêm khi dựng báo cáo ở E05-S3. |
| K3 | eval/score.ts dùng import.meta.url và chạy trực tiếp bằng node — tsconfig có module/target tương thích (ESM) để không vỡ typecheck không? | Đúng | typecheck qua; node 24 chạy trực tiếp .ts, đã thử eval:score ở máy. |
