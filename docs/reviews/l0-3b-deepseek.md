# DeepSeek review — l0-3b

Model: deepseek-reasoner. Diff so với: origin/main. 7 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 18022 (cache 512), ra 30884. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 72] lib/server/guard.ts:141** — Rate-limit đặt sau khi đọc body và sau kiểm tra kích thước
   - Kịch bản: Kẻ tấn công gửi POST chunked (không có Content-Length) với body >4MB: guard đọc trọn ~4MB rồi trả 413 tại dòng 143 TRƯỚC khi tới checkRateLimit (dòng 150), nên request quá cỡ không bao giờ bị 429; lặp lại vô hạn để ép buffer/CPU và vô hiệu hoá giới hạn quota cho đúng loại request đắt nhất.
   - Sửa: Gọi checkRateLimit (dựa trên IP lấy từ header, không cần body) trước readBodyWithLimit để mọi request đều bị tính quota trước khi buffer thân request.

## Cần kiểm tra ngoài diff

- Các route API (/api/v1/read, /api/v1/explain, TTS) đã thực sự được bọc bằng withGuard và handler dùng ctx.data thay vì đọc lại req.body (đã bị tiêu thụ) chưa?
- Trên Vercel, token đầu của x-forwarded-for có đáng tin (client không giả mạo được) để giới hạn theo IP không bị vượt dễ dàng không?
- errors.ts có map đúng các mã FORBIDDEN_ORIGIN/TOO_LARGE/RATE_LIMITED/METHOD_NOT_ALLOWED/DISABLED sang status 403/413/429/405/503 và log.ts không bao giờ ghi body/ảnh phiếu không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/server/guard.ts:141 Rate-limit đặt sau khi đọc body và sau kiểm tra kích thước | Đúng, giữ theo thiết kế | Thứ tự do `02-api.md` mục 2 quy định (kích thước, DISABLE_API, giới hạn IP, zod): client gửi thân quá lớn phải nhận 413 chứ không phải 429. Đọc tối đa 4 MB trong bộ nhớ là chi phí nhỏ và bị chặn bởi giới hạn thân của Vercel; hạn mức IP vẫn chặn trước khi gọi Google. Không đổi thứ tự. |
| K1 | Các route API (/api/v1/read, /api/v1/explain, TTS) đã thực sự được bọc bằng withGuard và handler dùng ctx.data thay vì đọc lại req.body (đã bị tiêu thụ) chưa? | Chưa có route | Chưa có route nào (và không còn route `tts`, ADR 0007). Thành tiêu chí của E01-S1: route chỉ dùng `ctx.data`, không đọc lại `req.body`. |
| K2 | Trên Vercel, token đầu của x-forwarded-for có đáng tin (client không giả mạo được) để giới hạn theo IP không bị vượt dễ dàng không? | Chưa kiểm | Giới hạn IP trong bộ nhớ vốn không chặn được nhiều IP (AD-10, đã ghi shortcut). Việc Vercel có ghi đè `x-forwarded-for` hay không phải kiểm trên deployment thật khi có route: tiêu chí của E01-S1. |
| K3 | errors.ts có map đúng các mã FORBIDDEN_ORIGIN/TOO_LARGE/RATE_LIMITED/METHOD_NOT_ALLOWED/DISABLED sang status 403/413/429/405/503 và log.ts không bao giờ ghi body/ảnh phiếu không? | Có | `ERROR_TABLE` khớp bảng mục 4 (test từng dòng ở L0-3a, và guard.test.ts kiểm 400, 403, 405, 413, 429, 503). `log()` chỉ nhận trường trong allowlist; test FAKE_MARK bắt console, stdout, stderr ở nhánh thành công, lỗi và thân sai. |
