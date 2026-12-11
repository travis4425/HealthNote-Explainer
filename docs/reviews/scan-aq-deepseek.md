# DeepSeek review — scan-aq

Model: deepseek-chat. Diff so với: main. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 11423 (cache 512), ra 299. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 80] scripts/check-no-keys.mjs:32** — Quét khoá AQ. trên chuỗi latin1 có thể bỏ sót
   - Kịch bản: File bundle chứa khoá AQ. ở dạng UTF-8; đọc bằng latin1 làm sai lệch byte đa byte, nhưng ký tự khoá đều ASCII nên thực tế vẫn khớp — rủi ro thấp. Tuy nhiên nếu file có BOM/UTF-16 thì regex không khớp và khoá lọt.
   - Sửa: Đọc bằng utf8 (hoặc thử cả utf8 và latin1) trước khi test regex.

## Cần kiểm tra ngoài diff

- Regex NEW_KEY có khớp đúng định dạng khoá AQ. thật (53 ký tự) hay có thể bỏ sót biến thể ngắn hơn/dài hơn?
- CI có thực sự chạy check-no-keys trên .next/static sau build như tài liệu K1 mô tả không?
- parseEnv có thực sự không kiểm định dạng khoá, và điều đó có chủ ý (chấp nhận mọi chuỗi) không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/check-no-keys.mjs:32 Quét khoá AQ. trên chuỗi latin1 có thể bỏ sót | Sai | Khoá chỉ có ký tự ASCII; UTF-8 và latin1 giải mã ASCII giống hệt nhau, nên không bỏ sót. Test dùng khoá giả 53 ký tự. |
| K1 | Regex NEW_KEY có khớp đúng định dạng khoá AQ. thật (53 ký tự) hay có thể bỏ sót biến thể ngắn hơn/dài hơn? | Sai | `AQ.` + từ 30 ký tự trở lên khớp mọi khoá dài hơn 33 ký tự, gồm 53; đuôi ngắn để tránh báo nhầm "FAQ.". |
| K2 | CI có thực sự chạy check-no-keys trên .next/static sau build như tài liệu K1 mô tả không? | Đúng | `ci.yml` bước "Scan static bundle" chạy `node scripts/check-no-keys.mjs .next/static`; chạy tay sau build sạch, thoát 0. |
| K3 | parseEnv có thực sự không kiểm định dạng khoá, và điều đó có chủ ý (chấp nhận mọi chuỗi) không? | Đúng | `GEMINI_API_KEY: z.string().optional()`; thêm test cho cả hai định dạng. |
