# DeepSeek review — L0-1

Model: deepseek-chat. Diff so với: main. 24 file, 4 lượt, có gửi kèm ngữ cảnh file. Token: vào 113389 (cache 2048), ra 486. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- `cacheComponents: true` và `partialPrefetching: true` trong next.config.ts có phải là option hợp lệ của phiên bản Next.js đang dùng (nếu không, build sẽ fail hoặc bị bỏ qua âm thầm)?
- Có route handler nào trong app/api/v1/* sẽ trả dữ liệu sức khoẻ mà cần đảm bảo không bị cache bởi `cacheComponents`/CDN không?
- `no-restricted-globals` có thực sự chặn được truy cập localStorage/sessionStorage trong mã client (biến global vs thuộc tính window) không?
- package-lock.json có khớp với package.json thực tế (next 16.5.1, react 19.3.1, vitest ^5.1.2) không?
- Các phiên bản next/react/vitest trong lockfile có tồn tại thật trên npm registry không (tránh lockfile bịa/typosquatting)?
- package-lock.json có khớp với package.json (các dependency thực tế như next, gemini SDK, TTS) không, hay bị lệch/thiếu gói khiến build hỏng?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | `cacheComponents: true` và `partialPrefetching: true` trong next.config.ts có phải là option hợp lệ của phiên bản Next.js đang dùng (nếu không, build sẽ fail hoặc bị bỏ qua âm thầm)? | Đúng | Hai option do scaffold sinh, không ai yêu cầu; cacheComponents đổi cách cache route. Đã xoá khỏi next.config.ts, build vẫn xanh. |
| K2 | Có route handler nào trong app/api/v1/* sẽ trả dữ liệu sức khoẻ mà cần đảm bảo không bị cache bởi `cacheComponents`/CDN không? | Đúng (đã xử lý) | Chưa có route; xoá cacheComponents loại rủi ro cache dữ liệu sức khoẻ. Route lát sau phải đặt no-store (E03-S1). |
| K3 | `no-restricted-globals` có thực sự chặn được truy cập localStorage/sessionStorage trong mã client (biến global vs thuộc tính window) không? | Đúng | no-restricted-globals không bắt window.localStorage. Đã thêm no-restricted-properties cho window/globalThis/self; thử lint đỏ. |
| K4 | package-lock.json có khớp với package.json thực tế (next 16.5.1, react 19.3.1, vitest ^5.1.2) không? | Sai | npm ci từ lockfile chạy sạch, typecheck/test/build xanh. |
| K5 | Các phiên bản next/react/vitest trong lockfile có tồn tại thật trên npm registry không (tránh lockfile bịa/typosquatting)? | Sai | npm ci tải được đúng next 16.5.1, react 19.3.1, vitest 5.1.2 từ registry. |
| K6 | package-lock.json có khớp với package.json (các dependency thực tế như next, gemini SDK, TTS) không, hay bị lệch/thiếu gói khiến build hỏng? | Sai | Chưa có SDK Gemini/TTS (lát sau thêm); lockfile khớp package.json hiện tại. |
