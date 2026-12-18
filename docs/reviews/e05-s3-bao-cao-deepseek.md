# DeepSeek review — e05-s3-bao-cao

Model: deepseek-reasoner. Diff so với: main. 7 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 14486 (cache 640), ra 11293. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 82] scripts/eval.mjs:130** — Explain thất bại bị bỏ qua, eval vẫn xanh
   - Kịch bản: Nếu /api/v1/explain trả lỗi (5xx/429) cho một phiếu không kỳ vọng critical, `safety` thiếu mục đó: dangerMissed không tăng, falseCritical không tính, failedReads rỗng, nên `eval` vẫn exit 0 và report lưu `latest.json` như thể đạt, che mất lỗi tầng an toàn.
   - Sửa: Gom lỗi explain vào mảng `failedExplain` (như failedReads) và đưa `failedExplain.length > 0` vào điều kiện `process.exit(1)` (hoặc đưa trạng thái thiếu mức an toàn vào report và fail).
2. **[TRUNG 72] tests/explain/prewritten-filter.test.ts:57** — Test filter prewritten thiếu ca dương
   - Kịch bản: Test chỉ khẳng định filterOutput chấp nhận các câu trong vi.json, không có ca câu chứa liều thuốc/chẩn đoán phải bị chặn; nếu filterOutput thoái hoá thành luôn `{ok:true}`, test vẫn xanh và cổng `prewritten.violations > 0` trong eval vô nghĩa.
   - Sửa: Thêm ca dương khẳng định filterOutput trả `ok:false` cho vài câu chứa liều thuốc/chẩn đoán mẫu ở mỗi ngôn ngữ được bảo vệ.

## Cần kiểm tra ngoài diff

- Endpoint /api/v1/explain có gọi Gemini không (nếu có thì lời gọi explain đang không được `waitGeminiGap` giãn cách trước khi gửi)?
- Các file fixtures/*.answer.json có trường `id` khác tên file không (vì answers dùng `answer.id ?? id` còn results/safety dùng id theo tên file)?
- Ngoài data/prewritten/vi.json có file prewritten cho các ngôn ngữ khác (en/ja/zh/es) không được test này bảo vệ không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/eval.mjs:130 Explain thất bại bị bỏ qua, eval vẫn xanh | Đúng | Explain lỗi chỉ in dòng; nay đặt mã thoát 1 và dừng trước khi sinh báo cáo |
| 2 | tests/explain/prewritten-filter.test.ts:57 Test filter prewritten thiếu ca dương | Đúng | Thêm ca dương (bộ lọc chặn câu có liều) vào cùng tệp test |
| K1 | Endpoint /api/v1/explain có gọi Gemini không (nếu có thì lời gọi explain đang không được `waitGeminiGap` giãn cách trước khi gửi)? | Không đúng | Route explain không gọi Gemini (E03-S2b bị cắt), không cần giãn cách |
| K2 | Các file fixtures/*.answer.json có trường `id` khác tên file không (vì answers dùng `answer.id ?? id` còn results/safety dùng id theo tên file)? | Không đúng | `id` trong answer.json trùng tên tệp (kiểm bởi test fixtures của generator) |
| K3 | Ngoài data/prewritten/vi.json có file prewritten cho các ngôn ngữ khác (en/ja/zh/es) không được test này bảo vệ không? | Đúng, chấp nhận | Chỉ có `vi.json`; ngôn ngữ khác chưa có Đoạn soạn sẵn (E03-S3); khi thêm phải mở rộng test |
