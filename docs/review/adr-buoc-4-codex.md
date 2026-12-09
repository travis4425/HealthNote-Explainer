# Soát ADR 0001–0005 và GLOSSARY bằng Codex (10/12/2026)

Hai vòng, chỉ gửi văn bản ADR, GLOSSARY và PRD; không gửi ảnh hay phiếu.

## Vòng 1: REVISE, 11 phát hiện

| # | ADR | Phát hiện | Kết luận kiểm chứng | Xử lý |
|---|---|---|---|---|
| 1 | 0001 | Máy chủ phải tự kiểm an toàn toàn Phiên trước khi giải thích, 0 lời gọi Gemini khi nguy hiểm | Đúng: máy chủ không giữ trạng thái, Giao diện có thể bị bỏ qua (INV-4, 5). Phần "xác nhận đúng bản đã dò" thì Sai: máy chủ không giữ trạng thái nên không kiểm được, INV-6 nằm ở Giao diện | Thêm vào Decision và Confirmation |
| 2 | 0001 | Cổng CI thiếu số cảnh báo nguy hiểm sai; bộ lọc đường dẫn hẹp; tách khoá; chặn fork | Đúng (E05-REQ-07 có số cảnh báo sai) | Sửa |
| 3 | 0001 | Trần kích thước, hạn chờ phía máy chủ, `no-store`, test log mọi route | Đúng | Sửa |
| 4 | 0001 | Bộ đếm trong bộ nhớ không giữ được trần qua nhiều instance | Đúng | Ghi rủi ro; hỏi Travis (OQ-12) |
| 5 | 0002 | Điều khoản Gemini: Google vẫn ghi log ở bậc trả phí; cấm "medical advice"; cấm người dưới 18 | Đúng, đã đối chiếu aistudio.google.com/docs/terms | Ghi vào ADR; hỏi Travis |
| 6 | 0002 | Ghi mã mô hình và phiên bản prompt, Kho nguồn, bộ mẫu; tiêu chí Flash-Lite không được dùng OKR-1 | Đúng | Sửa |
| 7 | 0003 | Chỉ gửi văn bản đã lọc; chỉ dùng giọng có `localService`; escape SSML | Đúng | Sửa |
| 8 | 0003 | Chirp 3 HD có `<prosody pitch>` | Đúng, đã đối chiếu tài liệu Google; ADR viết sai | Sửa |
| 9 | 0004 | Gắn nguồn theo mã đoạn bằng code; tên mơ hồ thì coi như không có nguồn; ghi căn cứ được dùng lại | Đúng | Sửa |
| 10 | 0005 | Code dựng "so với phiếu" và URL; lọc trước khi hiện, đọc, xuất; khớp với lịch CI | Đúng | Sửa |
| 10b | 0005 | Mở rộng bộ lọc sang chẩn đoán và lời khuyên thuốc không có liều | Không áp dụng: Travis giới hạn bộ lọc ở mẫu liều; phần còn lại do promptfoo kiểm | Giữ theo Travis |

## Vòng 2: REVISE, 6 điểm nhỏ (hết 2 vòng, Claude tự sửa)

| Phát hiện | Kết luận | Xử lý |
|---|---|---|
| NFR-5 vẫn yêu cầu bộ đếm trong bộ nhớ | Đúng | Hỏi Travis (OQ-12) |
| E05 ghi bộ lọc đường dẫn CI hẹp hơn ADR 0001 | Đúng | Sửa 03-prd-epics |
| Trần 4 MB chưa áp cho route giải thích và TTS; test chưa kiểm `no-store` | Đúng | Sửa 0001 |
| Mã phiên bản Gemini; tiêu chí tốc độ Flash-Lite dùng sai OKR-4 | Đúng | Sửa 0002 |
| Route TTS bị gọi thẳng có thể đọc văn bản chưa lọc | Đúng | Route TTS tự chạy Bộ lọc đầu ra (0003) |
| Kết luận chữ (E03-REQ-14) chưa có ô và chưa được lọc | Đúng | Thêm ô `kết luận chữ` vào khuôn (0005) |

## ADR 0006 (Đoạn soạn sẵn), sau vòng hỏi 2 của Travis

| Vòng | Phát hiện | Kết luận | Xử lý |
|---|---|---|---|
| 1 | Nhánh Kết luận chữ có phủ định và chưa loại trừ chưa ghi trong luồng | Đúng | Thêm bước 3 và test hai chiều vào 0006 |
| 1 | Thiếu trường hợp không tra được nguồn, khớp nhiều đoạn, "không xác định" | Đúng | Thêm bước 2 vào 0006 |
| 1 | Viết lại Kết luận chữ thiếu khuôn, câu dự phòng, bộ ≥ 30 ca, báo số riêng | Đúng | Thêm bước 4 và Confirmation vào 0006 |
| 1 | CI chưa kích hoạt khi đổi tệp Đoạn soạn sẵn; phép so Flash-Lite lệch | Đúng | Sửa 0001, 0002 |
| 1 | Thiếu xác nhận trước khi công khai: ô 18 tuổi, NFR-9, `DISABLE_API`, trần chi phí, hạn mức TTS | Đúng | Sửa 0002, 0006 |
| 2 | Hạn chờ 30 s của máy chủ trùng hạn chờ của Giao diện, câu dự phòng có thể không về kịp | Đúng | Máy chủ huỷ ở 25 s (0001) |

Hết 2 vòng; điểm vòng 2 là sửa một dòng nên không gửi lại.
