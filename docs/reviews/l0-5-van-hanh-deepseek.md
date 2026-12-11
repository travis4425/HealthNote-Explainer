# DeepSeek review — l0-5-van-hanh

Model: deepseek-chat. Diff so với: origin/main. 2 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 3475 (cache 512), ra 178. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- Các header bảo mật (CSP, Referrer-Policy, Permissions-Policy, X-Content-Type-Options, HSTS) được khai báo ở đâu trong repo (next.config.js hay middleware) và có thực sự áp cho mọi route không?
- `ENABLE_CAPTURE` và `DISABLE_API` có được đọc/kiểm tra trong code (route handler) để thực sự chặn gọi ngoài và chụp phiếu không, hay chỉ là biến môi trường chưa dùng?
- `GEMINI_API_KEY` có bị đọc ở phía client hoặc lộ qua biến `NEXT_PUBLIC_*` hay log không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | Các header bảo mật (CSP, Referrer-Policy, Permissions-Policy, X-Content-Type-Options, HSTS) được khai báo ở đâu trong repo (next.config.js hay middleware) và có thực sự áp cho mọi route không? | Có | `next.config.ts:39` khai báo qua `headers()` với `source: "/:path*"`; curl lên Production thấy đủ 5 header. |
| K2 | `ENABLE_CAPTURE` và `DISABLE_API` có được đọc/kiểm tra trong code (route handler) để thực sự chặn gọi ngoài và chụp phiếu không, hay chỉ là biến môi trường chưa dùng? | Một phần | `ENABLE_CAPTURE` có hàm cổng `captureAllowed` trong `lib/server/env.ts`; `DISABLE_API` mới được đọc ở env, phần bọc guard là L0-3b. Chưa có route nào dùng; README chỉ mô tả cách đặt biến. |
| K3 | `GEMINI_API_KEY` có bị đọc ở phía client hoặc lộ qua biến `NEXT_PUBLIC_*` hay log không? | Không | grep: không có `NEXT_PUBLIC_*` nào; `GEMINI_API_KEY` chỉ xuất hiện ở `lib/server/env.ts`; CI quét bundle tĩnh tìm khoá. |
