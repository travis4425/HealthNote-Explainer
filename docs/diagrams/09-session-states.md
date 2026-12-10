# 09. Sơ đồ trạng thái của Phiên

Sơ đồ mô tả vòng đời của một **Phiên** (`Session`) trong bộ nhớ trình duyệt từ lúc mở trang cho tới khi đóng trang (mọi dữ liệu biến mất). Người dùng phải xác nhận đủ 18 tuổi trước khi đọc ảnh và bấm `"Tôi đã dò lại"` trước khi kiểm an toàn và giải thích; Phiên ở mức `"nguy hiểm"` kết thúc ở màn liên hệ bác sĩ.
Liên quan: INV-1, INV-4, INV-5, INV-6, E01-REQ-24; ADR 0001, ADR 0006.

```mermaid
stateDiagram-v2
    state "Mới" as Moi
    state "Đã đọc" as DaDoc
    state "Đã dò" as DaDo
    state "Đã kiểm" as DaKiem
    state "Đã giải thích" as DaGiaiThich
    state "Chỉ hiện màn liên hệ bác sĩ" as HienLienHeBacSi

    [*] --> Moi : Mở trang
    Moi --> DaDoc : Đã xác nhận 18 tuổi & đọc ảnh thành công
    Moi --> Moi : Ảnh mờ, không phải phiếu chữ, lỗi hoặc quá hạn (giữ Ảnh phiếu, thử lại)
    DaDoc --> DaDo : Người dùng sửa xong & bấm "Tôi đã dò lại"
    DaDo --> DaKiem : Máy chủ chạy Bộ kiểm an toàn

    DaKiem --> HienLienHeBacSi : Mức an toàn = "nguy hiểm"
    DaKiem --> DaGiaiThich : Mức an toàn khác "nguy hiểm"
    DaKiem --> DaKiem : Lỗi hoặc quá hạn khi giải thích (vẫn hiện bảng và Mức an toàn, thử lại)

    HienLienHeBacSi --> [*] : Đóng trang (mọi thứ mất)
    DaGiaiThich --> [*] : Đóng trang (mọi thứ mất)
    Moi --> [*] : Đóng trang (mọi thứ mất)
    DaDoc --> [*] : Đóng trang (mọi thứ mất)
    DaDo --> [*] : Đóng trang (mọi thứ mất)
```
