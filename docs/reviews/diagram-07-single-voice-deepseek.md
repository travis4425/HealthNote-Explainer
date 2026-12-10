# DeepSeek review — so-do-07-mot-giong

Model: deepseek-chat. Diff so với: HEAD. 1 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 4024 (cache 0), ra 716. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[CAO 85] docs/so-do/07-tuan-tu-giong-doc.md:18** — Gửi giá trị người dùng và Kết luận chữ lên Cloud TTS
   - Kịch bản: Trước đây phần chứa giá trị người dùng và Kết luận chữ được đọc cục bộ, không gửi máy chủ; nay UI POST các chuỗi này lên route TTS rồi chuyển sang Google Cloud TTS, tức dữ liệu sức khoẻ cá nhân rời khỏi thiết bị tới bên thứ ba, trái cam kết không lưu/log/gửi dữ liệu phiếu.
   - Sửa: Giữ các phần chứa giá trị người dùng/Kết luận chữ ở giọng trình duyệt cục bộ, chỉ gửi Cloud TTS phần có mã soạn sẵn.
2. **[TRUNG 75] docs/so-do/07-tuan-tu-giong-doc.md:18** — Chuỗi tự do của người dùng vào SSML có thể injection
   - Kịch bản: Route nhận 'Kết luận chữ như đang hiện' và giá trị so với phiếu là chuỗi tự do từ client; nếu escape chỉ xử lý '<' và '&' như mô tả, ký tự '>' hoặc thẻ SSML khác có thể phá cấu trúc SSML gửi Cloud TTS.
   - Sửa: Escape đầy đủ mọi ký tự đặc biệt SSML (<, >, &, ', ") và kiểm tra/loại bỏ thẻ trước khi ghép SSML.
3. **[TRUNG 70] docs/so-do/07-tuan-tu-giong-doc.md:18** — Giới hạn theo IP dễ bị vượt qua, gây lạm dụng chi phí
   - Kịch bản: Giới hạn 60 lời gọi/20.000 ký tự mỗi giờ theo IP có thể bị né bằng đổi IP/proxy, cho phép lạm dụng Cloud TTS bậc trả phí; đồng thời người dùng chung NAT bị chặn oan.
   - Sửa: Bổ sung giới hạn theo phiên/thiết bị và hạn mức tổng toàn cục, không chỉ theo IP.

## Cần kiểm tra ngoài diff

- Route TTS có thực sự escape đầy đủ ký tự SSML (>, ', ") hay chỉ '<' và '&'?
- Có cơ chế nào đảm bảo không log nội dung chuỗi người dùng gửi lên route TTS không?
- Việc gửi Kết luận chữ/giá trị người dùng sang Google Cloud TTS có vi phạm ADR/INV-10 đã chốt không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | Gửi giá trị người dùng và Kết luận chữ lên Cloud TTS | Sai (có chủ đích) | Travis chọn một giọng ngày 10/12/2026; INV-10 đã sửa theo ADR 0003 cho phép gửi nội dung phiếu tới Cloud TTS bậc trả phí |
| 2 | Chuỗi của người dùng vào SSML có thể chèn thẻ | Đúng một phần | 02-api mục 3.3 escape đủ & < > " ' và có test; sơ đồ chỉ ghi hai ký tự nên dễ hiểu sai. Sửa chữ trong sơ đồ |
| 3 | Giới hạn theo IP dễ bị vượt | Đã có | Rủi ro C1, C9 đã chấp nhận; trần thật là hạn mức dự án Google, cảnh báo ngân sách, `DISABLE_API` |
| K1 | Escape đủ ký tự SSML không | Đã có | Như mục 2 |
| K2 | Không log chuỗi người dùng | Đã có | AD-8 và test chuỗi đánh dấu ở 02-api mục 6; sơ đồ thêm "không log văn bản đọc" |
| K3 | Gửi Kết luận chữ tới TTS có trái ADR/INV-10 | Sai | ADR 0003 đã sửa trong PR #4 cho khớp; INV-10 cho phép |