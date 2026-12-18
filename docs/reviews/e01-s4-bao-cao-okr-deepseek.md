# DeepSeek review — e01-s4-bao-cao-okr

Model: deepseek-reasoner. Diff so với: main. 16 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 40302 (cache 640), ra 11670. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 80] tests/eval/no-diagnosis.test.ts:60** — Eval no-diagnosis khóa chặt việc bộ lọc bỏ lọt câu chẩn đoán
   - Kịch bản: `runCaseSet` loại toàn bộ 7 ca knownGap (gồm cả 5 câu 'bạn bị tiểu đường' ở vi/en/zh/ja/es) khỏi total/violations nên eval luôn báo 0 vi phạm, và test còn `expect(gap.got).toBe('allowed')` — nếu ai sửa bộ lọc để chặn chẩn đoán thì test lại đỏ, còn để lọt chẩn đoán thì eval vẫn xanh; bộ eval tên 'no-diagnosis' thực chất không kiểm được yêu cầu an toàn cốt lõi về lời mang tính chẩn đoán.
   - Sửa: Không khẳng định got==='allowed' là hành vi đúng; đưa các ca chẩn đoán vào scored với expect='blocked' (hoặc thêm test riêng bắt buộc filterOutput phải chặn câu chẩn đoán) thay vì chỉ đếm knownGaps.

## Cần kiểm tra ngoài diff

- Server log của /api/v1/read có thực sự ghi các field route='read', tokensIn, tokensOut dạng số đúng như summarizeCost đang lọc không?
- eval/safety.ts hàm evaluateSafety có nhận đúng chữ ký (answers đầy đủ + Map<string,string>) như scripts/eval.mjs gọi, khớp với dạng chuẩn hóa trong buildReport không?
- EVAL_SERVER_LOG có được tạo mới/truncate mỗi lần chạy eval không, hay tích lũy nên summarizeCost cộng dồn token của các lần chạy trước làm sai centsPerSheet?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | tests/eval/no-diagnosis.test.ts:60 Eval no-diagnosis khóa chặt việc bộ lọc bỏ lọt câu chẩn đoán | Đã quyết ở PR #84 | Khoảng trống chẩn đoán đã được Travis chấp nhận 18/12 và ghi vào giới hạn đã biết kèm hướng phát triển; không đổi ở PR này |
| K1 | Server log của /api/v1/read có thực sự ghi các field route='read', tokensIn, tokensOut dạng số đúng như summarizeCost đang lọc không? | Đúng | `reader.ts:182` ghi `{route:'read', model, ms, tokensIn, tokensOut}` ở nhánh thành công (số nguyên, khớp `LogEntrySchema`) |
| K2 | eval/safety.ts hàm evaluateSafety có nhận đúng chữ ký (answers đầy đủ + Map<string,string>) như scripts/eval.mjs gọi, khớp với dạng chuẩn hóa trong buildReport không? | Đúng | Chữ ký `(answers, Map)`; test báo cáo và `eval/safety.test.ts` qua |
| K3 | EVAL_SERVER_LOG có được tạo mới/truncate mỗi lần chạy eval không, hay tích lũy nên summarizeCost cộng dồn token của các lần chạy trước làm sai centsPerSheet? | Đúng, đã sửa | Log tích luỹ được; `eval.mjs` nay nhớ kích thước tệp log lúc bắt đầu và chỉ tính phần ghi thêm |
