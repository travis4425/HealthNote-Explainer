# DeepSeek review — ADR-0007

Model: deepseek-reasoner. Diff so với: main. 14 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 58375 (cache 512), ra 17241. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (4)

1. **[TRUNG 88] docs/adr/0007-che-do-demo-bac-mien-phi.md:57** — Mã lỗi sai Content-Type: ADR ghi 415, bảng lỗi 02-api ghi 400
   - Kịch bản: ADR 0007 nói sai kiểu nội dung trả 415, nhưng bảng lỗi 02-api mục 4 vẫn ghi 400 BAD_REQUEST cho 'sai Content-Type'; client/test kỳ vọng sai mã nên hợp đồng lệch.
   - Sửa: Thêm dòng 415 vào bảng lỗi 02-api, hoặc sửa ADR 0007 dùng 400 cho sai Content-Type, để hai tài liệu khớp.
2. **[TRUNG 80] docs/design/03-security.md:78** — I6 nói bật chụp được ở preview, trái ADR ép tắt mọi deployment Vercel
   - Kịch bản: Theo I6, preview có thể bật chụp kèm cảnh báo/đồng ý, nhưng ADR 0007 ép ENABLE_CAPTURE=0 trên mọi deployment Vercel (gồm preview), nên mô tả sai bề mặt rủi ro và kỳ vọng kiểm thử.
   - Sửa: Bỏ 'preview' khỏi I6; ghi rõ chỉ máy local Travis bật được, preview/prod luôn tắt.
3. **[TRUNG 78] docs/design/01-architecture.md:288** — Sót 'cả ba đường gọi ngoài (… TTS)': TTS đã bỏ, chỉ còn hai
   - Kịch bản: Bước kiểm trước phát hành yêu cầu xác nhận 'cả ba đường gọi ngoài (đọc ảnh, viết lại, TTS)' bằng 0, nhưng route TTS đã bị loại bỏ nên chỉ còn hai đường, khiến phạm vi kiểm sai.
   - Sửa: Đổi thành hai đường gọi ngoài (đọc ảnh, viết lại), bỏ TTS.
4. **[TRUNG 74] docs/design/01-architecture.md:39** — INV-10 cho phép phiếu thật lên Gemini miễn phí khi đồng ý, trái ADR 0007
   - Kịch bản: Người đọc INV-10 tưởng được gửi phiếu thật lên Gemini bậc miễn phí khi bật chụp và có đồng ý, trong khi ADR 0007 chỉ cho phiếu giả ở máy local và điều khoản Gemini cấm gửi dữ liệu nhạy cảm dù có đồng ý.
   - Sửa: Sửa INV-10: chỉ phiếu mẫu/phiếu giả tới bậc miễn phí; phiếu thật không bao giờ tới Gemini bậc miễn phí.

## Cần kiểm tra ngoài diff

- Trong chế độ demo, response `read` không trả ảnh hay đường dẫn ảnh mẫu — Giao diện lấy ảnh mẫu ở đâu để hiển thị cho bước dò lại (INV-6)?
- Hàm viết lại của `explain` có thực sự dùng chuỗi Kết luận chữ canonical lấy từ đáp án phía máy chủ thay vì chuỗi client gửi không?
- Ảnh và `<id>.answer.json` trong `fixtures/` có thực sự được đóng gói vào bản dựng prod của Next.js đúng như ADR 0007 giả định không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | docs/adr/0007-che-do-demo-bac-mien-phi.md:57 Mã lỗi sai Content-Type: ADR ghi 415, bảng lỗi 02-api ghi 400 | Đúng | Đã thống nhất mã `400` cho sai Content-Type ở ADR, khớp bảng lỗi 02-api. |
| 2 | docs/design/03-security.md:78 I6 nói bật chụp được ở preview, trái ADR ép tắt mọi deployment Vercel | Đúng | I6 còn ghi preview; đã sửa thành chỉ máy local, mọi deployment ép tắt (cùng kết luận vòng 1–2 của Codex). |
| 3 | docs/design/01-architecture.md:288 Sót 'cả ba đường gọi ngoài (… TTS)': TTS đã bỏ, chỉ còn hai | Đúng (đã sửa trước khi review xong) | Chữ "ba đường gọi ngoài" đã đổi thành "hai"; khớp dòng 287 hiện tại. |
| 4 | docs/design/01-architecture.md:39 INV-10 cho phép phiếu thật lên Gemini miễn phí khi đồng ý, trái ADR 0007 | Đúng | INV-10 ở 01-architecture và PRD đã sửa: mọi deployment chỉ phiếu mẫu; ảnh ngoài bộ mẫu chỉ local và là phiếu giả. |
| K1 | Trong chế độ demo, response `read` không trả ảnh hay đường dẫn ảnh mẫu — Giao diện lấy ảnh mẫu ở đâu để hiển thị cho bước dò lại (INV-6)? | Đúng, đã xử lý | Giao diện lấy ảnh từ `public/samples/` (bản sao công khai ảnh giả), `read` không trả ảnh; ghi vào Confirmation của ADR. |
| K2 | Hàm viết lại của `explain` có thực sự dùng chuỗi Kết luận chữ canonical lấy từ đáp án phía máy chủ thay vì chuỗi client gửi không? | Đúng, đã xử lý | ADR và 02-api nay ghi rõ dùng chuỗi chuẩn từ đáp án ở máy chủ; có ca test payload bằng dữ liệu chuẩn của fixture. Cần kiểm lại khi viết code (E01-S1). |
| K3 | Ảnh và `<id>.answer.json` trong `fixtures/` có thực sự được đóng gói vào bản dựng prod của Next.js đúng như ADR 0007 giả định không? | Chưa kiểm được ở bước tài liệu | Đã có trong Confirmation: kiểm bằng một lần `read` với `sampleId` trên preview thật; việc của lát L0-3/E01-S1. |
