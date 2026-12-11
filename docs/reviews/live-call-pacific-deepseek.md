# DeepSeek review — live-call-pacific

Model: deepseek-chat. Diff so với: origin/main. 2 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 3987 (cache 512), ra 131. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- Intl.DateTimeFormat('en-CA') có luôn trả về đúng dạng YYYY-MM-DD trên mọi runtime/Node version mục tiêu (một số ICU cũ trả MM/DD/YYYY)?
- consumeLiveCall có được gọi đồng thời (concurrent requests) trong cùng process không, vì liveCallCount không atomic có thể vượt budget?
- ADR 0007 có thực sự quy định reset theo giờ Pacific không, hay chỉ là giả định trong comment?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | Intl.DateTimeFormat('en-CA') có luôn trả về đúng dạng YYYY-MM-DD trên mọi runtime/Node version mục tiêu (một số ICU cũ trả MM/DD/YYYY)? | Không quan trọng | Chuỗi chỉ dùng làm khoá so sánh bằng nhau, không phân tích; dạng nào cũng đúng miễn nhất quán. Test pass trên Node 24 (Vercel Node 24, ICU đầy đủ), kể cả mốc PST và PDT. |
| K2 | consumeLiveCall có được gọi đồng thời (concurrent requests) trong cùng process không, vì liveCallCount không atomic có thể vượt budget? | Sai | Hàm đồng bộ, không có `await` giữa kiểm và tăng, nên trong một process JS đơn luồng là nguyên tử. Nhiều instance thì bộ đếm riêng từng cái: đã chấp nhận trong ADR 0007 (N chỉ là ước tính, 429 của Google là nguồn sự thật). |
| K3 | ADR 0007 có thực sự quy định reset theo giờ Pacific không, hay chỉ là giả định trong comment? | Có | ADR 0007 ghi "đặt lại lúc nửa đêm giờ Pacific như Google" (mục 2 và Confirmation). |
