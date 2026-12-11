# DeepSeek review — l0-gop

Model: deepseek-chat. Diff so với: origin/main. 62 file, 2 lượt, có gửi kèm ngữ cảnh file. Token: vào 79097 (cache 1024), ra 704. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[CAO 90] lib/server/log.ts:33** — log() vẫn ném lỗi, trái với hợp đồng 'không bao giờ ném'
   - Kịch bản: Comment nói 'Never throws' nhưng code `throw new Error("Invalid log entry")` khi safeParse thất bại; một route gọi log() với giá trị không khớp SAFE_TOKEN_RE (vd model từ env có ký tự lạ) sẽ biến request thành công thành 500.
   - Sửa: Bỏ throw, thay bằng ghi {"code":"LOG_INVALID"} và return.
2. **[TRUNG 80] lib/server/env.ts:44** — Bộ đếm live-call trong bộ nhớ không an toàn khi nhiều instance
   - Kịch bản: consumeLiveCall dùng biến module-level; trên Vercel nhiều instance/serverless mỗi cái có bộ đếm riêng nên ngân sách 16/ngày bị vượt nhiều lần, và mất khi cold start — không bảo vệ được hạn mức Gemini như thiết kế.
   - Sửa: Ghi rõ đây chỉ là giới hạn mềm cục bộ, hoặc dùng store chia sẻ; ít nhất thêm test/ghi chú rằng không đảm bảo trần toàn cục.
3. **[TRUNG 75] eval/score.ts:95** — Chấm điểm bỏ qua flag, che giấu lỗi đọc cờ H/L
   - Kịch bản: scoreFixture chỉ so name/value/unit/range; mô hình đọc sai cờ H/L (quan trọng cho phân loại nguy hiểm) vẫn đạt 100% accuracy, làm báo cáo độ chính xác sai lệch.
   - Sửa: Thêm so khớp flag vào fieldCounts/correctItems hoặc ghi rõ ngoài phạm vi kèm test riêng.

## Cần kiểm tra ngoài diff

- Route nào gọi log() với giá trị lấy từ env (GEMINI_MODEL_READER/TEXT) có thể chứa ký tự ngoài SAFE_TOKEN_RE không?
- consumeLiveCall có được gọi ở mọi đường gọi Gemini (read và explain rewrite) không?
- Có test nào khẳng định log() không ném khi entry sai không?
- eval/score.ts có thực sự tồn tại và export scoreFixture/scoreAll/FixtureAnswer/FixtureResult đúng chữ ký test dùng không?
- lib/server/log.ts có ném lỗi (throw) khi gặp key lạ/chuỗi quá dài thay vì chỉ ghi marker LOG_INVALID không?
- next.config có export getSecurityHeaders(isProd) và securityHeaders tính theo NODE_ENV tại thời điểm import không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/server/log.ts:33 log() vẫn ném lỗi, trái với hợp đồng 'không bao giờ ném' | Đúng, đã sửa | Commit db6e0f0 chỉ sửa comment, code vẫn ném (lỗi lọt khi ghép). Nay ghi {"code":"LOG_INVALID"} rồi return; test log đổi sang khẳng định không ném và marker đúng. |
| 2 | lib/server/env.ts:44 Bộ đếm live-call trong bộ nhớ không an toàn khi nhiều instance | Đúng, đã chấp nhận | Có ghi shortcut trong code; ngân sách 16 lượt/ngày của chế độ demo chỉ cần gần đúng (ADR 0007), nâng cấp khi lên nhiều instance. |
| 3 | eval/score.ts:95 Chấm điểm bỏ qua flag, che giấu lỗi đọc cờ H/L | Sai (ngoài phạm vi) | Đã kết luận ở e05-s1-deepseek.md mục 2: E05-REQ-05 chỉ chấm tên, giá trị, đơn vị, khoảng. |
| K1 | Route nào gọi log() với giá trị lấy từ env (GEMINI_MODEL_READER/TEXT) có thể chứa ký tự ngoài SAFE_TOKEN_RE không? | Chưa có route nào gọi | app/api chưa có route gọi log(); marker mới bảo vệ khi có. |
| K2 | consumeLiveCall có được gọi ở mọi đường gọi Gemini (read và explain rewrite) không? | Chưa áp dụng | Chưa có đường gọi Gemini; kiểm khi làm E01. |
| K3 | Có test nào khẳng định log() không ném khi entry sai không? | Nay có | Hai test log khẳng định không ném và chỉ ghi marker. |
| K4 | eval/score.ts có thực sự tồn tại và export scoreFixture/scoreAll/FixtureAnswer/FixtureResult đúng chữ ký test dùng không? | Có | scoreFixture/scoreAll và kiểu được export; tests/eval/score.test.ts pass. |
| K5 | lib/server/log.ts có ném lỗi (throw) khi gặp key lạ/chuỗi quá dài thay vì chỉ ghi marker LOG_INVALID không? | Đúng, đã sửa | Trùng mục 1. |
| K6 | next.config có export getSecurityHeaders(isProd) và securityHeaders tính theo NODE_ENV tại thời điểm import không? | Có | next.config.ts:23 getSecurityHeaders(isProduction), :33 securityHeaders; tests/headers.test.ts pass. |
