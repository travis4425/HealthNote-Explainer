# Soát thiết kế bước 7 bằng Codex (codex-review:plan)

Ngày 10/12/2026. Tài liệu soát: `docs/design/01-architecture.md`, `02-api.md`, `03-security.md`, `04-thresholds.md`, `05-critical-keywords.md`, `GLOSSARY.md`. Tối đa 2 vòng (AI-RULES §9). Kết quả: **REVISE ở cả hai vòng**; Claude kiểm từng điểm trên tài liệu và sửa sau vòng 2, không gửi vòng 3.

## Vòng 1 (8 điểm)

| # | Phát hiện | Kết luận | Xử lý |
|---|---|---|---|
| 1 | Phủ định lan sang phát hiện dương tính trong cùng mệnh đề ("Không thấy tràn khí…, có thuyên tắc phổi"; "PE present, pneumothorax absent") | Đúng | 05 §2 bước 6: phạm vi phủ định theo từng lần khớp, chắn bởi Cụm khẳng định (§4.5); thêm test |
| 2 | Phiếu nhiều trang có nhiều Kết luận chữ, mô hình chỉ có một | Đúng | `conclusions[]` theo `pageId`; giới hạn cả Phiên, `400` khi vượt; `causes` có `pageId`; Giao diện chỉ gọi khi mọi trang đã đọc và dò |
| 3a | Giá trị có dấu so sánh ("> 400 mg/dL") rơi xuống nhánh cờ | Đúng | AD-5 bước 2: khoảng một phía, nằm trọn trong miền nguy hiểm thì "nguy hiểm", giao một phần thì "không xác định" |
| 3b | Đặt nhánh mẫu nước tiểu trước ngưỡng in trên phiếu | Sai một phần | Quyết định của Travis là Bảng ngưỡng không áp cho nước tiểu; ngưỡng do phòng xét nghiệm in vẫn dùng. Codex đồng ý ở vòng 2 |
| 4 | Ghi ngược hệ số đếm tế bào; test hai đơn vị không thể cho cùng kết quả sau làm tròn | Đúng | Sửa chữ hệ số (/1000); test theo từng dòng, nêu chênh lệch thận trọng |
| 5 | Nguồn phospho (UIA là "significant"), UIA huyết học đã bao gồm biên, tiêu chí giảm tiểu cầu của BRN | Đúng (theo trang nguồn Codex đọc) | Sửa 04 §2, §3, ghi chú |
| 6 | Hạn mức Gemini, Cloud TTS tính theo dự án, không theo khoá; danh sách origin; 40 lượt so với NFR-5 | Đúng | Dự án Google Cloud riêng cho prod; chế độ dự phòng NFR-5; origin chính xác; giải thích 40 lượt đọc trang |
| 7 | EXIF chỉ bỏ ở luồng Giao diện; TTS nhận văn bản tuỳ ý | Đúng | Ghi giới hạn EXIF; thêm AD-11 (TTS nhận phần có mã) |
| 8 | Viết lại Kết luận chữ: một ô không ghép về từng đoạn được; là mức S | Đúng | Để sau, lát đầu trả `fallback`; khi làm thì một lời gọi, một đoạn; loại mọi đoạn có Từ khoá nặng |

## Vòng 2 (5 điểm)

| # | Phát hiện | Kết luận | Xử lý |
|---|---|---|---|
| 1 | Mẫu nước tiểu có ngưỡng in một phía vẫn mượn phía kia từ Bảng ngưỡng máu | Đúng | AD-5 bước 1: quy tắc *tra bảng* dùng chung (mẫu máu hoặc không rõ, đơn vị khớp); ngưỡng in phải cùng đơn vị, thấp < cao; thêm test |
| 2 | "Không thấy tràn khí…, ghi nhận thuyên tắc phổi" vẫn bị phủ định cả hai; test đang theo ngoại lệ chưa duyệt | Đúng | Phạm vi phủ định dừng ở Cụm khẳng định hoặc ở dấu phẩy theo sau bởi Cụm mở nhận định; không phụ thuộc thứ tự; kỳ vọng test theo E02-REQ-23 hiện hành |
| 3 | "1 200", "1,200.0" không được đọc là số; thứ tự gộp nhiều cách đọc chưa rõ | Đúng | AD-6: cú pháp số chặt có dấu nhóm (cả NBSP); "nguy hiểm" > "không xác định" > "lệch" > "bình thường" |
| 4 | `compare` của TTS vẫn gửi chuỗi tuỳ ý tới Google | Đúng | Lúc đầu bỏ `compare` và đọc "so với phiếu" bằng giọng trình duyệt. Travis không duyệt việc tách hai giọng (10/12/2026), nên AD-11 quay về một giọng Cloud TTS; rủi ro còn lại được chặn bằng giới hạn độ dài, hạn mức 20.000 ký tự mỗi IP mỗi giờ, Bộ lọc đầu ra trên mọi câu (03 C3) |
| 5 | Hai hợp đồng khác nhau cho `DISABLE_API` | Đúng | `read`, `tts` trả `503`; `explain` trả `200` đúng schema; test 0 lời gọi Google |

Không còn bất đồng với Codex. Ngoại lệ "nghi ngờ dưới phủ định" (05 §2a): Travis duyệt 10/12/2026.
