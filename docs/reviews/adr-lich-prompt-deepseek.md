# DeepSeek review — adr-lich-prompt

Model: deepseek-chat. Diff so với: origin/main. 1 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 9793 (cache 512), ra 174. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- Ngày 'Travis chốt 11/12/2026' và hạn Devpost 26/12 có khớp với lịch thực tế của dự án không (diff chỉ là tài liệu, không ảnh hưởng code)?
- Dự án Gemini `eval` dùng cho bộ đủ có tách khỏi dự án prod/preview để không lẫn hạn mức không?
- Việc ghi sẵn kết quả đọc trên prod trong 21–23/12 có vô tình ghi đè/không khớp dấu vân tay phiên bản prompt đóng băng 20/12 không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | Ngày 'Travis chốt 11/12/2026' và hạn Devpost 26/12 có khớp với lịch thực tế của dự án không (diff chỉ là tài liệu, không ảnh hưởng code)? | Đúng | Ngày 11/12 là ngày Travis chốt trong yêu cầu; hạn 26/12 05:00 GMT+7 lấy từ AI-RULES §9. |
| K2 | Dự án Gemini `eval` dùng cho bộ đủ có tách khỏi dự án prod/preview để không lẫn hạn mức không? | Sai (đã đúng) | ADR 0007 mục Decision đã tách bốn dự án prod, ci, eval, local; đoạn thêm nói rõ dự án eval. |
| K3 | Việc ghi sẵn kết quả đọc trên prod trong 21–23/12 có vô tình ghi đè/không khớp dấu vân tay phiên bản prompt đóng băng 20/12 không? | Sai (đã đúng) | Báo cáo chỉ sinh khi mọi phiếu cùng một dấu vân tay phiên bản (đoạn ngay trên); prompt đóng băng 20/12 là điều kiện để dấu vân tay không đổi. |
