# 08. Mô hình bộ nhớ trình duyệt (thay ERD)

Sơ đồ lớp mô tả dữ liệu của một **Phiên** (`Session`) chỉ tồn tại trong bộ nhớ trình duyệt; **Máy chủ** không giữ trạng thái và dự án không có cơ sở dữ liệu (không có ERD). **Bảng ngưỡng** (`ThresholdTable`) và **Kho nguồn** (`SourceLibrary`) là các tệp tĩnh trong repo dùng để tra cứu.
Liên quan: INV-1, INV-2, INV-4, INV-8, NFR-4; ADR 0001, ADR 0004.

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
    }

    class Item {
        +string ten
        +string giaTri
        +string donVi
        +string khoangThamChieuTrenPhieu
        +string co
        +string nguongNguyHiemTrenPhieu
        +number doTinCay
        +SafetyLevel mucAnToan
    }

    class Conclusion {
        +string vanBanGoc
        +boolean coCumPhuDinh
        +string banVietLai
    }

    class SafetyLevel {
        <<enumeration>>
        binhThuong
        lech
        nguyHiem
        khongXacDinh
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
    Session "1" *-- "0..1" Conclusion : "gồm Kết luận chữ"
    Session ..> SafetyLevel : "đặt Mức an toàn"
    Item ..> SafetyLevel : "có Mức an toàn"
    Item ..> ThresholdTable : "tra cứu"
    Item ..> SourceLibrary : "tra cứu"

    note for Session "Tất cả chỉ ở bộ nhớ trình duyệt, Máy chủ không giữ"
```
