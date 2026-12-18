# DeepSeek review — chot-reader-lite

Model: deepseek-reasoner. Diff so với: main. 18 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 43295 (cache 0), ra 28649. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[TRUNG 88] scripts/run-live.mjs:9** — Model dự phòng vẫn là gemini-3.8-flash, ghi sai nhãn kết quả
   - Kịch bản: Khi chạy script mà GEMINI_MODEL_READER không được nạp (thiếu trong .env.local), server dùng mặc định mới gemini-3.5-flash-lite nhưng script ghi model: "gemini-3.8-flash" vào fixtures/<id>.read.json; nhãn "chạy bằng <mô hình>" và dấu vân tay bộ đo bị sai.
   - Sửa: Đổi fallback thành gemini-3.5-flash-lite hoặc dùng đúng model server trả về, không ghi đè bằng giá trị env/mặc định.
2. **[TRUNG 80] README.md:47** — README vẫn ghi ngân sách prod 16 lượt/ngày
   - Kịch bản: Dòng chỉnh sửa cập nhật mô hình/RPD 500 nhưng vẫn giữ "Ngân sách Đọc lại trực tiếp của prod là 16 lời gọi mỗi ngày (chừa 4 làm lề)", trái với DAILY_LIVE_CALL_BUDGET = 400 và ADR 0007 (chừa 100 trong RPD 500); người vận hành hiểu sai hạn mức.
   - Sửa: Sửa thành 400 lời gọi/ngày (chừa 100 trong RPD 500).
3. **[TRUNG 75] scripts/run-live.mjs:25** — Lỗi 502 bị bỏ qua, không thử lại, dễ trộn phiên bản
   - Kịch bản: ADR ghi 2/10 lần gọi đầu gặp 502 thoáng qua, nhưng script chỉ log FAIL rồi continue, không thử lại và vẫn thoát 0; nếu phiếu đó đã có <id>.read.json cũ, file cũ ở phiên bản mô hình trước còn lại trong khi các phiếu khác đã ghi lại, trộn kết quả khác phiên bản.
   - Sửa: Thử lại có backoff/jitter cho lỗi tạm thời và thoát mã khác 0 (không giữ file cũ) khi một phiếu thất bại.

## Cần kiểm tra ngoài diff

- Trên Vercel prod và .env.example, GEMINI_MODEL_READER/GEMINI_MODEL_TEXT có còn đặt gemini-3.8-flash không, và nhánh viết lại Kết luận chữ dùng model nào?
- Nhánh viết lại Kết luận chữ của /api/v1/explain (kể cả khi ENABLE_CAPTURE=0) có được tính vào ngân sách 400 lời gọi/ngày không?
- Có test hoặc thành phần UI nào khác còn hard-code ngân sách 16 lượt hoặc tên gemini-3.8-flash sẽ lệch/vỡ sau thay đổi này không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/run-live.mjs:9 Model dự phòng vẫn là gemini-3.8-flash, ghi sai nhãn kết quả | Đúng | Fallback đã đổi thành gemini-3.5-flash-lite; chạy script vẫn nạp GEMINI_MODEL_READER từ môi trường |
| 2 | README.md:47 README vẫn ghi ngân sách prod 16 lượt/ngày | Đúng | Câu ngân sách cuối dòng 47 còn ghi 16; đã sửa thành 400 (chừa 100) |
| 3 | scripts/run-live.mjs:25 Lỗi 502 bị bỏ qua, không thử lại, dễ trộn phiên bản | Đúng | Lần chạy 18/12 gặp 2/10 lỗi 502 thoáng qua, thử lại tay thì qua; script giờ thử lại tối đa 2 lần với 502/504, cách nhau 4,5 s |
| K1 | Trên Vercel prod và .env.example, GEMINI_MODEL_READER/GEMINI_MODEL_TEXT có còn đặt gemini-3.8-flash không, và nhánh viết lại Kết luận chữ dùng model nào? | Không đúng | .env.example để trống cả hai biến; Vercel do Travis đổi sau khi chốt; vai viết lại Kết luận chữ chưa có code (E03-S2b bị cắt) |
| K2 | Nhánh viết lại Kết luận chữ của /api/v1/explain (kể cả khi ENABLE_CAPTURE=0) có được tính vào ngân sách 400 lời gọi/ngày không? | Không đúng | Nhánh viết lại chưa tồn tại (route explain không gọi mô hình); bộ đếm chỉ trừ ở route read nhánh live |
| K3 | Có test hoặc thành phần UI nào khác còn hard-code ngân sách 16 lượt hoặc tên gemini-3.8-flash sẽ lệch/vỡ sau thay đổi này không? | Không đúng | grep toàn repo: chỉ ADR 0002 (lịch sử quyết định, đã có mục cập nhật) còn nhắc 3.8; test dùng hằng DAILY_LIVE_CALL_BUDGET |
