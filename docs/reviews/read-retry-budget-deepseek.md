# DeepSeek review — read-retry-budget

Model: deepseek-chat. Diff so với: main. 2 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 11458 (cache 640), ra 119. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- READER_TIMEOUT_MS trong lib/server/reader.ts có đúng là 40_000 ms như test giả định không?
- consumeLiveCall() có trừ lượt ngay cả khi canRetry=false (không thử lại) không, và điều đó có chủ đích không?
- withGuard có tự áp timeout/abort riêng dưới 60 s khiến TOTAL_BUDGET_MS 55 s không khớp không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | READER_TIMEOUT_MS trong lib/server/reader.ts có đúng là 40_000 ms như test giả định không? | Đúng | `READER_TIMEOUT_MS = 40_000` (#78); test dùng giờ giả 10 s và 20 s nên không phụ thuộc giá trị trần ngoài phép cộng 40 s |
| K2 | consumeLiveCall() có trừ lượt ngay cả khi canRetry=false (không thử lại) không, và điều đó có chủ đích không? | Không đúng | `canRetry && consumeLiveCall()` đoản mạch: khi `canRetry` sai thì không trừ lượt; test 'muộn' kiểm chỉ 1 lời gọi Gemini |
| K3 | withGuard có tự áp timeout/abort riêng dưới 60 s khiến TOTAL_BUDGET_MS 55 s không khớp không? | Không đúng | `guard.ts` không đặt timeout riêng; giới hạn duy nhất là `maxDuration = 60` của Vercel |
