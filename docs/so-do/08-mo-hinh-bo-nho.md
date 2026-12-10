# 08. Mô hình bộ nhớ trình duyệt (thay ERD)

Sơ đồ lớp mô tả dữ liệu của một **Phiên** (`Session`) chỉ tồn tại trong bộ nhớ trình duyệt; **Máy chủ** không giữ trạng thái và dự án không có cơ sở dữ liệu (không có ERD). **Bảng ngưỡng** (`ThresholdTable`) và **Kho nguồn** (`SourceLibrary`) là các tệp tĩnh trong repo dùng để tra cứu.
Liên quan: INV-1, INV-2, INV-4, INV-8, NFR-4, E01-REQ-07; ADR 0001, ADR 0004; thiết kế bước 7 (`docs/thiet-ke/01-architecture.md` mục 6, kiểu TypeScript tên tiếng Anh). Kết luận chữ chỉ giữ nguyên văn; kết quả kiểm an toàn và bản viết lại nằm trong trả lời của route giải thích.

```mermaid
classDiagram
    class Session {
        +string ngonNgu
        +boolean daXacNhan18Tuoi
        +string trangThai
        +SafetyLevel mucAnToanPhien
    }

    class ReportImage {
        +string idTrang
        +blob duLieuAnhJPEG
        +number chieuRongPx
        +number chieuCaoPx
        +string trangThai
    }

    class Item {
        +string idTrang
        +string ten
        +string giaTri
        +string donVi
        +string khoangThamChieuTrenPhieu
        +string co
        +string nguongNguyHiemTrenPhieu
        +Specimen mauBenhPham
        +number doTinCay
        +SafetyLevel mucAnToan
    }

    class Conclusion {
        +string idTrang
        +string vanBanGoc
    }

    class SafetyLevel {
        <<enumeration>>
        binhThuong
        lech
        nguyHiem
        khongXacDinh
    }

    class Specimen {
        <<enumeration>>
        mau
        nuocTieu
        khac
        khongRo
    }

    class ThresholdTable {
        <<static file>>
        +string chiSo
        +string donVi
        +number nguongThap
        +number nguongCao
        +string nguon
    }

    class SourceLibrary {
        <<static file>>
        +string maDoan
        +string chiSo
        +string[] tenGoiKhac
        +string urlMedlinePlus
    }

    Session "1" *-- "1..4" ReportImage : "gồm Ảnh phiếu"
    Session "1" *-- "0..n" Item : "gồm Mục"
    Session "1" *-- "0..4" Conclusion : "gồm Kết luận chữ, tối đa một mỗi trang"
    Session ..> SafetyLevel : "đặt Mức an toàn"
    Item ..> SafetyLevel : "có Mức an toàn"
    Item ..> ThresholdTable : "tra cứu (chỉ mẫu máu hoặc không rõ)"
    Item ..> Specimen : "có mẫu bệnh phẩm"
    Item --> ReportImage : "thuộc trang"
    Conclusion --> ReportImage : "thuộc trang"
    Item ..> SourceLibrary : "tra cứu"

    note for Session "Tất cả chỉ ở bộ nhớ trình duyệt, Máy chủ không giữ"
    note for ReportImage "trangThai: chờ đọc, đã đọc, lỗi. Còn trang chờ hoặc lỗi thì chưa cho giải thích"
```
