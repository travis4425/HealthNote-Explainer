# 10. Sơ đồ user flow (khớp tên 7 màn ở `docs/ui/`)

Mỗi hộp là một màn mock ở bước 6 (số là tiền tố tên file). Hình thoi là điểm rẽ do Máy chủ hoặc Giao diện quyết. Màn 04 là điểm cuối: Phiên "nguy hiểm" không đi tiếp sang giải thích (INV-5). Màn 07 mở được từ màn 01.
Liên quan: UJ-1 đến UJ-5, E01-REQ-04 đến 06, 14, 24; E02-REQ-12; E03-REQ-13; ADR 0001, ADR 0006.

```mermaid
flowchart TD
    S01["01 Bắt đầu: chọn ngôn ngữ, xác nhận 18 tuổi"]
    S02["02 Chụp: chụp hoặc chọn ảnh, thêm trang (tối đa 4)"]
    S03["03 Dò lại: bảng cạnh ảnh gốc, sửa, Tôi đã dò lại"]
    S04["04 Nguy hiểm: 115, các Mục gây ra, nghe thông điệp"]
    S05["05 Giải thích: thẻ Mục, Nghe, Kết luận chữ"]
    S06["06 Câu hỏi: in hoặc Lưu thành PDF"]
    S07["07 Độ chính xác: số đo và giới hạn đã biết"]

    S01 -->|"Đã tick 18 tuổi, bấm Bắt đầu"| S02
    S01 -->|"Về độ chính xác"| S07
    S07 -->|"Quay lại"| S01

    S02 -->|"Ảnh mờ, tối, không phải phiếu chữ"| S02
    S02 -->|"Lỗi hoặc quá 30 giây: Thử lại (giữ ảnh)"| S02
    S02 -->|"Đọc phiếu thành công"| S03

    S03 -->|"Chụp lại"| S02
    S03 -->|"Tôi đã dò lại: Máy chủ kiểm an toàn"| Q{"Mức an toàn của Phiên?"}
    Q -->|"nguy hiểm"| S04
    Q -->|"bình thường, lệch hoặc có Mục không xác định"| S05

    S05 -->|"Lỗi hoặc quá hạn khi giải thích: Thử lại"| S05
    S05 -->|"Lưu danh sách câu hỏi"| S06
    S06 -->|"Quay lại"| S05
```
