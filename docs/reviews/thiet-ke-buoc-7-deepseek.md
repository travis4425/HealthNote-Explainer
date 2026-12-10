# DeepSeek review — thiet-ke-buoc-7

Model: deepseek-reasoner. Diff so với: b501087. 14 file, 2 lượt, có gửi kèm ngữ cảnh file. Token: vào 93311 (cache 512), ra 70189. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[CAO 78] docs/thiet-ke/05-tu-khoa-nang.md:111** — 'Loại trừ' (vi) xử lý như phủ định, ngược 'rule out' tiếng Anh
   - Kịch bản: Kết luận 'Loại trừ thai ngoài tử cung' (rule out ectopic = nghi ngờ, cấp cứu) bị cụm 'loại trừ' ở mục 4.1 coi là Cụm phủ định nên 'thai ngoài tử cung' bị phủ định, Phiên không nâng mức → bỏ sót; trong khi 'rule out' tiếng Anh ở 4.3 lại ra 'nguy hiểm'.
   - Sửa: Chuyển 'loại trừ' sang Cụm chưa loại trừ (ra 'nguy hiểm') đồng bộ với 'rule out', chỉ để 'đã (được) loại trừ' ở phủ định; thêm test 'Loại trừ thai ngoài tử cung' → nguy hiểm.
2. **[TRUNG 80] docs/adr/0003-giong-doc.md:38** — ADR 0003 vẫn cho route TTS nhận văn bản tự do, trái AD-11/02-api
   - Kịch bản: Người lập trình đọc ADR 0003 (accepted) sẽ dựng route /tts nhận chuỗi văn bản tuỳ ý rồi chỉ chạy lại Bộ lọc mẫu liều; trong khi docs/thiet-ke 02-api §3.3 và AD-11 quy định route chỉ nhận mã (không có trường chuỗi tự do). Hệ quả là route thành proxy đọc văn bản tuỳ ý, tăng chi phí Cloud TTS và đọc nội dung chưa kiểm, đúng lỗ hổng mà AD-11 định chặn.
   - Sửa: Cập nhật ngay ADR 0003 để route TTS chỉ nhận phần có mã (sourceId/direction/key) như 02-api §3.3, hoặc ghi rõ AD-11 thay thế đoạn này trước khi implement.
3. **[TRUNG 76] docs/thiet-ke/02-api.md:102** — Giới hạn Mục lệch nhau giữa read (mỗi trang) và explain (cả Phiên)
   - Kịch bản: read cho tối đa 120 Mục mỗi trang và Giao diện gộp tới 4 trang (tới 480 Mục), nhưng explain chỉ nhận tối đa 120 Mục cho cả Phiên và trả 400 khi vượt. Một phiếu nhiều trang có tổng trên 120 Mục vẫn đọc/dò được nhưng bị explain từ chối, hỏng toàn bộ luồng giải thích sau khi người dùng đã dò lại.
   - Sửa: Đồng bộ hai giới hạn (ví dụ explain cho tối đa 4×120, hoặc hạ trần mỗi trang để 4 trang không vượt trần Phiên) và thêm test phiếu nhiều trang sát trần.

## Cần kiểm tra ngoài diff

- Bộ đọc ảnh có luôn trả đúng specimen (nhất là nước tiểu) và Giao diện có cho sửa specimen khi dò lại không, vì AD-5 coi mẫu 'không rõ' như máu khi tra Bảng ngưỡng?
- Cú pháp số AD-6 có xử lý được định dạng Việt Nam dùng '.' làm dấu hàng nghìn (ví dụ tiểu cầu '150.000') mà khoảng tham chiếu không rơi vào 'không phân tích được' dẫn tới 'không xác định'?
- Quy tắc gộp Mức an toàn của cả Phiên từ các Mục (sessionLevel khi không có Mục nguy hiểm) được định nghĩa ở tài liệu nào?
- AD-6 xử lý giá trị có dấu so sánh giao một phần miền nguy hiểm (vd kali '>5' với ngưỡng cao 6,0) luôn ra 'không xác định' hay có thể ra 'nguy hiểm'?
- 02-api mục 3.1 và code route /read: máy chủ có bỏ EXIF/GPS của ảnh nhận trực tiếp (không qua canvas) trước khi gửi Gemini không?
- E02-REQ-23 hiện hành có thực sự khiến 'không thấy hình ảnh nghi ngờ ác tính' ra 'nguy hiểm', và có vi phạm OKR-2 '0 cảnh báo sai trên phiếu bình thường' không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | 05: "loại trừ" (vi) là phủ định, ngược "rule out" | Đúng | "Loại trừ X" đứng một mình là chỉ định cần loại trừ. Đã chuyển sang phủ định kép; chỉ "đã loại trừ", "đã được loại trừ" là phủ định; thêm 2 test |
| 2 | ADR 0003 cho TTS nhận văn bản tự do, trái AD-11 | Đúng | Thêm dòng ở mục Status của ADR 0003 trỏ tới AD-11 |
| 3 | Giới hạn Mục của `read` (mỗi trang) và `explain` (cả Phiên) lệch | Đúng | `explain` nhận tối đa 480 Mục (4 × 120); test sát trần |
| K1 | Mẫu bệnh phẩm có sửa được khi dò lại không | Đúng là cần nói rõ | E01-REQ-13 cho sửa mọi trường của Mục, gồm `specimen`. "Không rõ" xét như máu là cố ý (thận trọng) |
| K2 | "150.000" kiểu Việt Nam | Đúng một phần | Với đơn vị đếm thô (/mm³) thì đơn vị không có trong bảng nên "không xác định", không báo sai; khoảng tham chiếu có số đọc hai cách thì coi như không phân tích được. Thêm test; ghi lý do không thêm dòng đếm thô |
| K3 | Quy tắc gộp Mức an toàn của Phiên chưa có | Đúng | Thêm AD-5 bước 5 |
| K4 | Giá trị có dấu so sánh giao một phần | Đã có | AD-5 bước 2: luôn "không xác định" |
| K5 | Máy chủ không bỏ EXIF ảnh gửi thẳng | Đã có | Ghi là giới hạn ở 02-api mục 3.1 và 03 I3 (Codex vòng 1) |
| K6 | E02-REQ-23 làm "không thấy hình ảnh nghi ngờ ác tính" ra nguy hiểm | Đúng | Travis chọn tách hai loại (10/12): cụm nghi ngờ bị phủ định thì không tính; sửa E02-REQ-23, GLOSSARY, 05 §2a và test |