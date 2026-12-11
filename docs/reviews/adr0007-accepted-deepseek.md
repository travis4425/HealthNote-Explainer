# DeepSeek review — adr0007-accepted

Model: deepseek-chat. Diff so với: origin/main. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 30320 (cache 512), ra 596. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 75] docs/adr/0007-che-do-demo-bac-mien-phi.md:67** — Mâu thuẫn: preview không có khoá Gemini riêng nhưng vẫn gọi explain rewrite
   - Kịch bản: ADR nói bốn dự án (prod/ci/eval/local) nhưng preview không được gán dự án nào; mục 2 nói preview 'không có lượt trực tiếp' nhưng explain rewrite trên preview vẫn gọi Gemini thật (chỉ chặn read). Preview sẽ phải dùng khoá của prod hoặc ci, ăn vào RPD 20 của dự án đó — trái với tuyên bố 'không ăn vào hạn mức của ci'.
   - Sửa: Chỉ định rõ preview dùng khoá nào (thêm dự án `preview` hoặc tắt hẳn explain rewrite trên preview) và cập nhật mục 1, 2 cho khớp.
2. **[TRUNG 72] docs/adr/0007-che-do-demo-bac-mien-phi.md:67** — Bộ đếm 16 lượt trong bộ nhớ instance không chặn được vượt RPD 20
   - Kịch bản: Vercel chạy nhiều instance; mỗi instance giữ bộ đếm riêng nên tổng lời gọi 'trực tiếp' trên prod có thể vượt 16 (và cả 20 RPD) khi request rơi vào nhiều instance, khiến Google trả 429 giữa lúc chấm. ADR thừa nhận 'N chỉ là ước tính' nhưng vẫn đặt ngân sách cứng 16 dựa trên bộ đếm đó.
   - Sửa: Ghi rõ ngân sách 16 chỉ là mục tiêu mềm và 429 của Google là chốt; hoặc hạ ngân sách theo số instance tối đa, hoặc dùng bộ đếm chia sẻ.

## Cần kiểm tra ngoài diff

- Preview deployment được cấu hình biến môi trường khoá Gemini nào (prod, ci, hay dự án riêng)?
- explain rewrite trên preview có bị tắt khi ENABLE_CAPTURE=0 không, hay vẫn gọi Gemini thật?
- Số instance Vercel tối đa của prod trong giờ chấm là bao nhiêu để đánh giá rủi ro vượt RPD?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | docs/adr/0007-che-do-demo-bac-mien-phi.md:67 Mâu thuẫn: preview không có khoá Gemini riêng nhưng vẫn gọi explain rewrite | Đúng một phần | Mục 2 đã nói preview không có lượt trực tiếp và kết quả viết lại Kết luận của phiếu mẫu đã ghi sẵn, nên đường đọc phiếu mẫu không gọi Gemini. ADR chưa nói rõ bước `explain` trên preview dùng khoá nào; để chốt ở E01 (explain) và ghi vào ADR khi đó. Không sửa ADR đã accepted trong PR này. |
| 2 | docs/adr/0007-che-do-demo-bac-mien-phi.md:67 Bộ đếm 16 lượt trong bộ nhớ instance không chặn được vượt RPD 20 | Đúng, đã chấp nhận | ADR đã ghi: bộ đếm trong bộ nhớ instance nên N chỉ là ước tính, nguồn sự thật là 429 của Google; ngân sách 16 chừa 4 lề và mục 3 xử lý 429 (quay về kết quả ghi sẵn). |
| K1 | Preview deployment được cấu hình biến môi trường khoá Gemini nào (prod, ci, hay dự án riêng)? | Chưa quyết | Xem mục 1: preview không có lượt trực tiếp; khoá cho `explain` trên preview chốt ở E01. |
| K2 | explain rewrite trên preview có bị tắt khi ENABLE_CAPTURE=0 không, hay vẫn gọi Gemini thật? | Chưa quyết | Cùng mục 1, chốt ở E01. |
| K3 | Số instance Vercel tối đa của prod trong giờ chấm là bao nhiêu để đánh giá rủi ro vượt RPD? | Không cần | Rủi ro đã được chấp nhận ở mục 2 và bù bằng lề 4 lượt và xử lý 429; không biết số instance trước khi triển khai. |
