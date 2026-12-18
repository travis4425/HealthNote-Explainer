# DeepSeek review — e03-s5-khong-chan-doan

Model: deepseek-reasoner. Diff so với: main. 3 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 13178 (cache 640), ra 4911. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[CAO 82] tests/eval/no-diagnosis.test.ts:57** — Eval no-diagnosis loại toàn bộ ca chẩn đoán qua knownGap
   - Kịch bản: 5 ca chẩn đoán (nd-05/13/21/29/37) và 2 ca ngừng thuốc đều gắn knownGap nên bị loại khỏi total/violations; test còn khẳng định gap.got==='allowed'. Vì vậy bộ eval tên 'no-diagnosis' vẫn xanh dù filterOutput cho lời chẩn đoán đi qua, và nếu lập trình viên sửa để chặn chẩn đoán thì test lại đỏ (đảo ngược yêu cầu an toàn).
   - Sửa: Bỏ cờ knownGap khỏi các ca chẩn đoán/ngừng thuốc (hoặc thêm assertion bắt filterOutput phải chặn), không khẳng định got==='allowed' như hành vi đúng.

## Cần kiểm tra ngoài diff

- data/prewritten/*.json có khớp PrewrittenEntrySchema (phonetic + high/low/in_range.whatIs/questions) để countPrewrittenViolations không throw khi chạy test không?
- filterOutput(text, lang) có trả về object {ok:boolean} đúng như eval giả định không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | tests/eval/no-diagnosis.test.ts:57 Eval no-diagnosis loại toàn bộ ca chẩn đoán qua knownGap | Đúng một phần | 7/42 câu (5 câu chẩn đoán, 2 câu bảo ngừng thuốc không kèm liều) lọt bộ lọc; đây là khoảng trống thật của bộ lọc (chỉ chặn thuốc kèm liều) chứ không phải test nới lỏng. Đã ghi vào giới hạn đã biết, báo cáo riêng, và khoá danh sách 7 id trong test để thay đổi phải có chủ ý. Chữ hiển thị hiện chỉ đến từ Đoạn soạn sẵn đã kiểm. Chưa mở rộng bộ lọc (thay đổi logic an toàn, cần Travis duyệt) |
| K1 | data/prewritten/*.json có khớp PrewrittenEntrySchema (phonetic + high/low/in_range.whatIs/questions) để countPrewrittenViolations không throw khi chạy test không? | Không đúng | Test `countPrewrittenViolations` chạy qua: 5 tệp, 0 vi phạm |
| K2 | filterOutput(text, lang) có trả về object {ok:boolean} đúng như eval giả định không? | Không đúng | `filterOutput` trả `{ok, rule?}` (lib/filter/index.ts); test chạy trên bộ lọc thật |
