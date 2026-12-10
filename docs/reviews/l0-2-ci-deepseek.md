# DeepSeek review — l0-2-ci

Model: deepseek-chat. Diff so với: feat/l0-1-khung. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 4542 (cache 512), ra 274. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 75] scripts/check-no-keys.mjs:33** — Quét nhị phân bằng includes có thể bỏ sót key
   - Kịch bản: Buffer.includes(string) so khớp theo UTF-8; nếu key bị chia cắt hoặc file nén/minified chứa chuỗi không liền mạch thì không phát hiện, đồng thời đọc toàn bộ file lớn vào RAM gây chậm/OOM trong CI.
   - Sửa: Đọc theo stream/chunk và so khớp Buffer của prefix, hoặc giới hạn kích thước và dùng indexOf trên Buffer.

## Cần kiểm tra ngoài diff

- Bước 'Scan static bundle' chạy sau 'Build' nhưng .next/static có tồn tại khi build fail hoặc khi Next không xuất static không?
- npm run build có thực sự tạo thư mục .next/static trong môi trường CI (không có env bí mật) không?
- Node 24 có được hỗ trợ chính thức cho toàn bộ toolchain (Next/vitest) trong repo không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/check-no-keys.mjs:33 Quét nhị phân bằng includes có thể bỏ sót key | Sai | Buffer.includes tìm theo byte; bundle JS là UTF-8 nên chuỗi AIza luôn là byte ASCII liền nhau; test đã có ca chứng minh. |
| K1 | Bước 'Scan static bundle' chạy sau 'Build' nhưng .next/static có tồn tại khi build fail hoặc khi Next không xuất static không? | Đúng, không ảnh hưởng | Build hỏng thì bước build đã đỏ trước; bước quét không chạy và job vẫn đỏ. |
| K2 | npm run build có thực sự tạo thư mục .next/static trong môi trường CI (không có env bí mật) không? | Đúng | Chạy thật ở máy: npm run build tạo .next/static, check-no-keys thoát 0. |
| K3 | Node 24 có được hỗ trợ chính thức cho toàn bộ toolchain (Next/vitest) trong repo không? | Đúng | Build, vitest, lint, typecheck đều chạy xanh trên Node 24.16 ở máy. |
