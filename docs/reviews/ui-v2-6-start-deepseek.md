# DeepSeek review — ui-v2-6-start

Model: deepseek-chat. Diff so với: origin/main. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 5589 (cache 640), ra 171. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- Route /accuracy có tồn tại và đọc đúng tham số ?lang= (có validate Lang) không?
- Các khoá t.priv1/t.priv2/t.priv3 trong Messages có còn được dùng ở nơi khác không (nếu không, việc bỏ hiển thị priv3 có làm mất nội dung cam kết quyền riêng tư bắt buộc không)?
- Nội dung privLine2 'chỉ dùng phiếu mẫu, không bao giờ dùng phiếu thật' có đúng với luồng thực tế (người dùng tải ảnh phiếu thật) không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | Route /accuracy có tồn tại và đọc đúng tham số ?lang= (có validate Lang) không? | Đúng | page.tsx kiểm LangSchema, mặc định vi. |
| K2 | Các khoá t.priv1/t.priv2/t.priv3 trong Messages có còn được dùng ở nơi khác không (nếu không, việc bỏ hiển thị priv3 có làm mất nội dung cam kết quyền riêng tư bắt buộc không)? | Sai | priv1-3 vẫn còn trong Messages; bản rút gọn vẫn nói ảnh không lưu, không tài khoản, có Gemini, không dùng phiếu thật. |
| K3 | Nội dung privLine2 'chỉ dùng phiếu mẫu, không bao giờ dùng phiếu thật' có đúng với luồng thực tế (người dùng tải ảnh phiếu thật) không? | Đúng một phần | Bản demo trên prod đặt ENABLE_CAPTURE=0 nên không có đường tải ảnh thật; dòng 1 vẫn mô tả đường chụp. Đã báo Travis. |
