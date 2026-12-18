# DeepSeek review — live-qua-tai

Model: deepseek-chat. Diff so với: main. 11 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 23967 (cache 512), ra 582. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 80] app/api/v1/read/route.ts:88** — Nhánh UPSTREAM_* trả liveRemaining nhưng không đánh dấu đã tiêu lượt
   - Kịch bản: consumeLiveCall() đã trừ 1 lượt trước khi gọi Gemini; khi Gemini lỗi 503/timeout, response trả liveCallsRemaining() (đã giảm) nhưng không có liveExhausted, và client không phân biệt được đây là lượt đã bị tiêu do lỗi upstream. Người dùng thấy liveRemaining giảm mà không có kết quả live, dễ hiểu nhầm; nếu liveRemaining về 0 thì nút tắt nhưng không có thông báo 'hết lượt' rõ ràng (chỉ có liveOverloaded).
   - Sửa: Cân nhắc hoàn lại lượt (không trừ) khi lỗi upstream, hoặc trả thêm cờ để UI phân biệt lượt bị tiêu do lỗi.
2. **[TRUNG 75] lib/client/read.ts:124** — ReadResponseSchema không khai báo liveExhausted, client bỏ qua cờ này
   - Kịch bản: Server trả liveExhausted: true khi hết ngân sách, nhưng ReadResponseSchema (zod) không có trường liveExhausted nên bị strip; toReadResult không đọc được. UI chỉ dựa vào liveRemaining === 0 để tắt nút, không phân biệt được 'hết lượt' với 'lỗi upstream'. Hợp đồng API (docs) nói có liveExhausted nhưng client không dùng.
   - Sửa: Thêm liveExhausted vào ReadResponseSchema và ReadResult, hoặc bỏ khỏi docs nếu không dùng.

## Cần kiểm tra ngoài diff

- liveCallsRemaining() sau consumeLiveCall() có trả đúng số còn lại (đã trừ lượt vừa dùng) không?
- Khi result.code là UPSTREAM_* ở nhánh ảnh tải lên (image), có cần fallback tương tự không, hay chỉ áp dụng cho sample?
- Test mới dùng fake timers với Date nhưng consumeLiveCall dùng bộ đếm toàn cục — có đảm bảo cô lập giữa các test không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | app/api/v1/read/route.ts:88 Nhánh UPSTREAM_* trả liveRemaining nhưng không đánh dấu đã tiêu lượt | Sai | `consumeLiveCall()` đã tăng bộ đếm trước lời gọi, nên `liveCallsRemaining()` sau đó đã trừ lượt vừa dùng (lượt lỗi vẫn tính, thận trọng với RPD). |
| 2 | lib/client/read.ts:124 ReadResponseSchema không khai báo liveExhausted, client bỏ qua cờ này | Đúng một phần, giữ | Client dựa vào `liveRemaining === 0` để tắt nút; `liveExhausted` là cờ cho người gọi khác, không cần cho Giao diện. |
| K1 | liveCallsRemaining() sau consumeLiveCall() có trả đúng số còn lại (đã trừ lượt vừa dùng) không? | Đúng | Xem mục 1. |
| K2 | Khi result.code là UPSTREAM_* ở nhánh ảnh tải lên (image), có cần fallback tương tự không, hay chỉ áp dụng cho sample? | Không cần | Nhánh ảnh tải lên không có kết quả ghi sẵn để quay về, và chỉ chạy local. |
| K3 | Test mới dùng fake timers với Date nhưng consumeLiveCall dùng bộ đếm toàn cục — có đảm bảo cô lập giữa các test không? | Sai | Bộ đếm theo ngày Pacific; mỗi ca đặt một ngày khác; `afterEach` trả đồng hồ thật. |
