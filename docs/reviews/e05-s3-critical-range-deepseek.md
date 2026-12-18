# DeepSeek review — e05-s3-critical-range

Model: deepseek-reasoner. Diff so với: feat/e05-s2-more-fixtures. 33 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 40071 (cache 640), ra 46122. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 80] lib/safety/parse.ts:80** — Bỏ nhãn 'Critical:' nhưng fallback vẫn parse chuỗi gốc
   - Kịch bản: criticalRange một vế có nhãn, ví dụ "Critical: ≥ 5,8 mmol/L": parseCriticalRange bỏ nhãn vào biến text nhưng khi parts.length!==2 (hoặc !a||!b) lại gọi parseRange(raw), nên trả null; ngưỡng in chặt hơn Bảng ngưỡng bị bỏ qua (K 5,9 với bảng 6,0 ra bình thường thay vì nguy hiểm).
   - Sửa: Dùng parseRange(text) (chuỗi đã bỏ nhãn) ở cả hai nhánh fallback thay vì parseRange(raw).

## Cần kiểm tra ngoài diff

- scripts/eval.mjs: evaluateSafety lấy item để phân loại nguy hiểm từ output đọc (có criticalRange) hay từ fixtures/*.answer.json (4 file mới không có criticalRange) — nếu từ answer.json thì 4 ca nguy hiểm mới không thể ra critical và số 0/12 trong latest.json là không nhất quán.

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/safety/parse.ts:80 Bỏ nhãn 'Critical:' nhưng fallback vẫn parse chuỗi gốc | Đúng | Nhãn bị bỏ nhưng nhánh rơi về vẫn parse chuỗi gốc (ra null, tức dùng Bảng ngưỡng: an toàn nhưng bỏ phí). Đã sửa: rơi về parseRange(text) đã bỏ nhãn; thêm test "Critical: ≥ 6,5 mmol/L". |
| K1 | scripts/eval.mjs: evaluateSafety lấy item để phân loại nguy hiểm từ output đọc (có criticalRange) hay từ fixtures/*.answer.json (4 file mới không có criticalRange) — nếu từ answer.json thì 4 ca nguy hiểm mới không thể ra critical và số 0/12 trong latest.json là không nhất quán. | Sai | scripts/eval.mjs dựng explainItems từ phản hồi đọc (body.items, có criticalRange), answer.json chỉ cho độ đúng và expectedSafety. Số 0/12 nhất quán. |
