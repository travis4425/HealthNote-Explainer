# DeepSeek review — e01-s3-do-lai

Model: deepseek-chat. Diff so với: main. 6 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 16068 (cache 640), ra 684. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (4)

1. **[CAO 85] app/_components/ReadFlow.tsx:214** — Nút giải thích bị xoá, chỉ còn confirm
   - Kịch bản: Người dùng không sửa gì nhưng muốn xem giải thích; trước đây có nút explain, giờ chỉ còn nút 'Tôi đã dò lại' trong ReviewScreen. Nếu người dùng không bấm confirm thì không có cách nào gọi explain, và luồng bị chặn khi items rỗng.
   - Sửa: Giữ nút explain riêng hoặc cho phép confirm không cần sửa; đảm bảo explain vẫn gọi được với result.items khi chưa confirm.
2. **[TRUNG 80] app/_components/ReadFlow.tsx:214** — onEdit xoá explained khi mọi thao tác sửa
   - Kịch bản: Mỗi lần gõ vào ô, dispatch gọi onEdit() xoá explained/checked/error. Nếu người dùng đã xem giải thích rồi sửa một ký tự, kết quả giải thích biến mất và phải confirm lại; nếu đang ở danger screen thì không có đường quay lại review.
   - Sửa: Chỉ reset explained khi thực sự rời khỏi trạng thái đã giải thích, hoặc giữ explained và đánh dấu stale thay vì xoá ngay.
3. **[TRUNG 75] lib/client/session.ts:44** — addItem tạo dòng rỗng vẫn confirm được
   - Kịch bản: Người dùng bấm 'Thêm dòng' rồi confirm ngay; item có name/value rỗng vẫn được gửi lên submitExplain, có thể làm sai bảng ngưỡng hoặc gây lỗi API.
   - Sửa: Chặn confirm khi có item name/value rỗng, hoặc lọc bỏ dòng rỗng trước khi gửi.
4. **[TRUNG 75] app/_components/ReviewScreen.tsx:125** — confirm dùng items cũ trước khi reducer chạy
   - Kịch bản: onClick gọi rawDispatch({type:'confirm'}) rồi onConfirm(items) với items từ render trước; nếu có thay đổi chưa render (ví dụ vừa edit), bảng gửi đi có thể lệch với state mới nhất.
   - Sửa: Tính items mới từ reducer hoặc gọi onConfirm sau khi state đã cập nhật (useEffect/ref).

## Cần kiểm tra ngoài diff

- submitExplain có validate item name/value rỗng không?
- DangerScreen có nút quay lại review không?
- unknownRows/dangerRows có xử lý item name rỗng không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | app/_components/ReadFlow.tsx:214 Nút giải thích bị xoá, chỉ còn confirm | Sai | Cố ý: nút 'Giải thích' cũ bị thay bằng 'Tôi đã dò lại' để không có đường vòng qua bước dò (INV-6); issue yêu cầu chỉ nút này mới chuyển bước |
| 2 | app/_components/ReadFlow.tsx:214 onEdit xoá explained khi mọi thao tác sửa | Sai | Cố ý: sửa bảng thì kết quả an toàn và giải thích cũ không còn đúng, phải dò và xác nhận lại |
| 3 | lib/client/session.ts:44 addItem tạo dòng rỗng vẫn confirm được | Đúng | Dòng thêm rỗng vẫn xác nhận được. Nút xác nhận tắt và hiện nhắc khi có dòng thiếu tên hoặc giá trị (5 ngôn ngữ) |
| 4 | app/_components/ReviewScreen.tsx:125 confirm dùng items cũ trước khi reducer chạy | Sai | `items` lấy từ state reducer của lần render đang hiển thị, đúng bảng người dùng thấy; không có dữ liệu cũ |
| K1 | submitExplain có validate item name/value rỗng không? | Không đúng | Schema route cho phép chuỗi rỗng; dòng rỗng giờ bị chặn từ giao diện |
| K2 | DangerScreen có nút quay lại review không? | Ngoài phạm vi | Hành vi DangerScreen có từ trước, không thuộc PR này |
| K3 | unknownRows/dangerRows có xử lý item name rỗng không? | Ngoài phạm vi | Nay không còn dòng thiếu tên gửi đi |
