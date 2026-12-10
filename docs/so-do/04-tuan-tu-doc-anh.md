# 04. Sơ đồ tuần tự: Đọc ảnh phiếu và Dò lại

Sơ đồ mô tả luồng từ khi **Bệnh nhân** chọn **Ảnh phiếu**, kiểm tra phía trình duyệt, gửi tới **route đọc ảnh** trên Máy chủ để gọi Gemini API (tối đa 25 s), cho tới khi người dùng **Dò lại** và xác nhận `"Tôi đã dò lại"`. Các nhánh lỗi được tách bằng khối `alt`.
Liên quan: INV-1, INV-6, E01-REQ-17, E01-REQ-24; ADR 0001, ADR 0002.

```mermaid
sequenceDiagram
    actor BN as Bệnh nhân
    participant UI as Giao diện (Next.js)
    participant R1 as route đọc ảnh
    participant GM as Gemini API (bậc trả phí)

    BN->>UI: Chọn Ảnh phiếu (1–4 trang)
    alt Chưa đánh dấu xác nhận 18 tuổi
        UI-->>BN: Chặn gửi (E01-REQ-24)
    else Từ chối quyền camera
        UI-->>BN: Đề nghị chọn ảnh từ thư viện
    else Ảnh mờ hoặc tối dưới ngưỡng
        UI-->>BN: Nêu lý do, nhắc chụp lại trước khi gửi
    else Hợp lệ
        UI->>UI: Thu nhỏ cạnh dài <= 1600 px, JPEG, chuỗi base64 <= 3 triệu ký tự (khoảng 2,2 MB ảnh)
    end
    Note over UI: Nhiều trang (mức S): mỗi trang một lời gọi, chạy song song, Giao diện gộp Mục và tô nổi Mục trùng tên

    BN->>UI: Gửi đọc ảnh
    UI->>R1: HTTPS POST, thân JSON (1 Ảnh phiếu, base64 <= 3 triệu ký tự)
    Note over UI: Giao diện tự huỷ chờ sau 30 s

    alt Thân request > 4 MB hoặc ảnh giải mã bất thường
        R1-->>UI: Mã lỗi kích thước (Cache-Control: no-store)
        UI-->>BN: Báo lỗi kích thước, giữ ảnh
    else Cờ DISABLE_API bật hoặc vượt giới hạn IP
        R1-->>UI: Mã lỗi tạm ngưng / giới hạn gọi (no-store)
        UI-->>BN: Thông báo thử lại sau, giữ ảnh
    else Hợp lệ
        R1->>GM: Gửi Ảnh phiếu + prompt đọc (huỷ sau 25 s)
        alt Quá hạn 25 s hoặc lỗi dịch vụ
            GM-->>R1: Lỗi / Quá hạn
            R1-->>UI: Mã lỗi (no-store, không log thân)
            UI-->>BN: Báo lỗi, giữ ảnh để thử lại
        else Không phải phiếu chữ / phim nền đen
            GM-->>R1: Báo loại ảnh không hợp lệ
            R1-->>UI: Mã lỗi loại ảnh (no-store)
            UI-->>BN: Báo chỉ nhận phiếu kết quả in chữ
        else Ảnh không đọc được
            GM-->>R1: Báo không trích được Mục
            R1-->>UI: Mã lỗi không đọc được (no-store)
            UI-->>BN: Nhắc chụp lại rõ hơn
        else Thành công
            GM-->>R1: Trả danh sách Mục + Kết luận chữ
            R1-->>UI: JSON Mục + Kết luận chữ (no-store)
            UI-->>BN: Hiện bảng Dò lại cạnh Ảnh phiếu gốc
            BN->>UI: So từng Mục, sửa nếu sai
            BN->>UI: Bấm "Tôi đã dò lại"
        end
    end
```
