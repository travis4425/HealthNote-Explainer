# DeepSeek review — l0-4-header

Model: deepseek-chat. Diff so với: feat/l0-1-khung. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 22072 (cache 512), ra 651. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[TRUNG 80] next.config.ts:5** — CSP dùng 'unsafe-inline' cho script, giảm mạnh chống XSS
   - Kịch bản: Kẻ tấn công chèn được script nội tuyến (qua lỗ hổng render, thư viện, hoặc dangerouslySetInnerHTML ngoài tầm ESLint) thì CSP không chặn, trong khi app xử lý dữ liệu sức khoẻ.
   - Sửa: Dùng nonce/hash cho script Next.js hoặc chấp nhận rủi ro có ghi nhận và bổ sung kiểm tra; nếu giữ 'unsafe-inline' thì phải có test/CI đảm bảo không có nguồn chèn HTML.
2. **[TRUNG 75] next.config.ts:40** — HSTS gửi cả trên môi trường dev/http
   - Kịch bản: Header Strict-Transport-Security được áp cho mọi môi trường kể cả local/preview http, có thể khiến trình duyệt dev pin HTTPS cho localhost gây khó chịu; đồng thời không có điều kiện production.
   - Sửa: Chỉ thêm HSTS khi isProduction (hoặc khi request là https).
3. **[TRUNG 70] tests/headers.test.ts:60** — Test không phát hiện 'unsafe-inline' trong script-src
   - Kịch bản: Test khẳng định script-src chứa 'unsafe-inline' là đúng, nên nếu sau này ai đó cố tình siết CSP (bỏ unsafe-inline) test sẽ fail; ngược lại test không bảo vệ được yêu cầu bảo mật thực. Đây là test khoá lại cấu hình yếu.
   - Sửa: Đổi test để khẳng định không có 'unsafe-inline' trong script-src (hoặc ghi rõ đây là ngoại lệ có chủ đích kèm kiểm tra bổ sung).

## Cần kiểm tra ngoài diff

- Header CSP trong next.config có thực sự được Next.js áp cho route API /api/v1/* không, hay chỉ áp cho trang?
- Có cơ chế nào (ESLint react/no-danger) thực sự được bật trong repo để giảm nhẹ rủi ro 'unsafe-inline' không?
- nextConfig.headers() có bị Next.js gọi lại mỗi request hay chỉ lúc build, ảnh hưởng việc đọc NODE_ENV?
- Có route nào render HTML từ dữ liệu người dùng (kết luận chữ, tên mục) bằng dangerouslySetInnerHTML không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | next.config.ts:5 CSP dùng 'unsafe-inline' cho script, giảm mạnh chống XSS | Đúng, đã chấp nhận | Quyết định có chủ đích ghi ở 03-security W1 (nonce buộc trang động); rủi ro nêu rõ, giảm nhẹ bằng react/no-danger. |
| 2 | next.config.ts:40 HSTS gửi cả trên môi trường dev/http | Sai | Trình duyệt bỏ qua HSTS gửi qua HTTP thường; localhost không bị ghim. |
| 3 | tests/headers.test.ts:60 Test không phát hiện 'unsafe-inline' trong script-src | Sai | Test không cần cấm unsafe-inline vì đó là lựa chọn đã chốt; test đã cấm https:, tên miền ngoài và unsafe-eval ở production. |
| K1 | Header CSP trong next.config có thực sự được Next.js áp cho route API /api/v1/* không, hay chỉ áp cho trang? | Đúng | Nguồn /:path* khớp cả /api/*; kiểm thật: curl -I trang chủ ở next start thấy đủ 5 header. |
| K2 | Có cơ chế nào (ESLint react/no-danger) thực sự được bật trong repo để giảm nhẹ rủi ro 'unsafe-inline' không? | Đúng | eslint.config.mjs bật react/no-danger ở mức error (L0-1). |
| K3 | nextConfig.headers() có bị Next.js gọi lại mỗi request hay chỉ lúc build, ảnh hưởng việc đọc NODE_ENV? | Đúng, không ảnh hưởng | next build và next start chạy NODE_ENV=production, nên CSP production; dev có unsafe-eval cho HMR. |
| K4 | Có route nào render HTML từ dữ liệu người dùng (kết luận chữ, tên mục) bằng dangerouslySetInnerHTML không? | Chưa có route | Hiện chưa có route nào; luật no-danger chặn từ đầu. |
