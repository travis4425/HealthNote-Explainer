# DeepSeek review — chot-reader-lite-2

Model: deepseek-chat. Diff so với: main. 24 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 47566 (cache 640), ra 487. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 80] scripts/run-live.mjs:9** — Ghi nhãn model từ env, không phải model server thực dùng
   - Kịch bản: Nếu GEMINI_MODEL_READER không được nạp (thiếu trong .env.local) hoặc khác giá trị server dùng, script vẫn ghi model mặc định/env vào fixtures/<id>.read.json, làm nhãn 'chạy bằng <mô hình>' và dấu vân tay bộ đo sai lệch so với lần đọc thật.
   - Sửa: Lấy tên model từ phản hồi server (hoặc bỏ trường model do script tự điền) thay vì đọc env phía client.
2. **[TRUNG 75] scripts/run-live.mjs:25** — Phiếu FAIL vẫn thoát 0 và giữ file cũ
   - Kịch bản: Khi một phiếu thất bại sau 3 lần thử (502/504), script chỉ log FAIL rồi continue và kết thúc với mã 0; nếu fixtures/<id>.read.json cũ tồn tại từ phiên bản model trước, file cũ còn lại trong khi các phiếu khác đã ghi lại, trộn kết quả khác phiên bản.
   - Sửa: Đặt process.exitCode khác 0 khi có phiếu thất bại và xoá/không giữ file .read.json cũ của phiếu đó.

## Cần kiểm tra ngoài diff

- Nhánh viết lại Kết luận chữ của /api/v1/explain có tồn tại và có trừ ngân sách DAILY_LIVE_CALL_BUDGET không?
- Trên Vercel prod và .env.example, GEMINI_MODEL_READER có còn đặt gemini-3.8-flash không?
- Có test/UI nào khác còn hard-code ngân sách 16 lượt hoặc tên gemini-3.8-flash không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/run-live.mjs:9 Ghi nhãn model từ env, không phải model server thực dùng | Đúng | Script giờ bắt buộc `GEMINI_MODEL_READER`, không còn model mặc định đoán; máy chủ dev và script phải nhận cùng giá trị |
| 2 | scripts/run-live.mjs:25 Phiếu FAIL vẫn thoát 0 và giữ file cũ | Đúng | Phiếu FAIL đặt `process.exitCode = 1`; file `.read.json` cũ vẫn giữ nhưng lỗi không còn im lặng |
| K1 | Nhánh viết lại Kết luận chữ của /api/v1/explain có tồn tại và có trừ ngân sách DAILY_LIVE_CALL_BUDGET không? | Không đúng | Route explain chưa có nhánh viết lại (E03-S2b bị cắt), không gọi Gemini |
| K2 | Trên Vercel prod và .env.example, GEMINI_MODEL_READER có còn đặt gemini-3.8-flash không? | Không đúng | `.env.example` để trống; Vercel do Travis đổi sau #66 |
| K3 | Có test/UI nào khác còn hard-code ngân sách 16 lượt hoặc tên gemini-3.8-flash không? | Không đúng | grep toàn repo, chỉ ADR 0002 (lịch sử) còn nhắc 3.8 |
