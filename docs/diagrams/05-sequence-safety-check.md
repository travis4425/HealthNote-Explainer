# 05. Sơ đồ tuần tự: Kiểm an toàn và quy tắc mệnh đề

Sơ đồ thứ nhất mô tả cách **route giải thích** chạy **Bộ kiểm an toàn** (`SafetyChecker`) bằng code thuần trên toàn bộ **Mục** đã dò và **Kết luận chữ**, không tin mức do trình duyệt gửi, kèm kiểm tra **Bảng ngưỡng** lúc khởi động. Sơ đồ thứ hai tóm tắt quy tắc xử lý từng mệnh đề có **Từ khoá nặng** (`SevereKeyword`).
Liên quan: INV-4, INV-5, E02-REQ-07, E02-REQ-14, E02-REQ-22, E02-REQ-23; ADR 0001, ADR 0006; thiết kế bước 7 (`docs/design/01-architecture.md` AD-5, AD-6; `docs/design/05-critical-keywords.md` mục 2).

```mermaid
sequenceDiagram
    participant UI as Giao diện (Next.js)
    participant R2 as route giải thích
    participant SC as Bộ kiểm an toàn (SafetyChecker)
    participant TT as Bảng ngưỡng (ThresholdTable)

    Note over R2,TT: Lúc khởi động: nếu Bảng ngưỡng lỗi thì Máy chủ từ chối khởi động
    Note over UI,R2: Giới hạn IP và trần 4 MB như file 04. DISABLE_API không chặn route này: vẫn kiểm an toàn và trả 200, phần viết lại dùng câu dự phòng

    UI->>R2: HTTPS POST toàn bộ Mục đã dò (kèm mẫu bệnh phẩm) + Kết luận chữ theo từng trang (không tin mức trình duyệt)
    R2->>SC: Kiểm an toàn toàn Phiên
    SC->>TT: Tra ngưỡng & đơn vị hợp lệ

    loop Từng Mục đã dò (mỗi số đọc được hai cách thì xét cả hai, lấy mức nặng hơn)
        alt Có ngưỡng in hợp lệ và tra được Bảng ngưỡng (tên khớp, mẫu máu hoặc không rõ, đơn vị khớp)
            SC->>SC: Mỗi phía lấy ngưỡng chặt hơn giữa phiếu và bảng, ghép ra thấp >= cao thì bỏ ngưỡng in
        else Chỉ có ngưỡng in hợp lệ (ví dụ mẫu nước tiểu, tên ngoài bảng)
            SC->>SC: Dùng ngưỡng in trên phiếu
        else Tên khớp bảng nhưng mẫu nước tiểu hoặc khác, hoặc không có dòng cùng đơn vị
            SC->>SC: Mục = "không xác định", dừng (không quy đổi đơn vị)
        else Tên khớp, mẫu máu hoặc không rõ, đơn vị khớp
            SC->>SC: Dùng dòng Bảng ngưỡng
        else Tên không có trong Bảng ngưỡng, không có ngưỡng in
            SC->>SC: Bỏ qua bước nguy hiểm
        end
        SC->>SC: Chạm hoặc vượt ngưỡng thì "nguy hiểm". Giá trị có dấu so sánh: nằm trọn miền nguy hiểm thì "nguy hiểm", giao một phần thì "không xác định"
        SC->>SC: Còn lại so khoảng tham chiếu hoặc cờ in trên phiếu: "bình thường" hoặc "lệch", không có cả hai thì "không xác định"
    end

    loop Từng lần khớp Từ khoá nặng trong Kết luận chữ (bỏ lần khớp nằm trong cụm ngoại lệ)
        alt Mệnh đề có Cụm chưa loại trừ đang hiệu lực (phủ định kép, hoặc cụm nghi ngờ không nằm trong phạm vi phủ định)
            SC->>SC: Mức an toàn Phiên = "nguy hiểm"
        else Từ khoá nằm trong phạm vi một Cụm phủ định đứng trước hoặc sau
            SC->>SC: Không nâng mức, hiện nguyên văn kèm "hãy hỏi bác sĩ về câu này", không gửi mô hình
        else Còn lại (kể cả phạm vi không rõ)
            SC->>SC: Mức an toàn Phiên = "nguy hiểm"
        end
    end
    Note over SC: Phạm vi phủ định dừng ở ranh giới mệnh đề, Cụm khẳng định, dấu phẩy theo quy tắc (thiết kế bước 7, file 05 mục 2)
    alt Mức an toàn Phiên là "nguy hiểm"
        SC-->>R2: "nguy hiểm" + các Mục/mệnh đề gây ra
        Note over R2: 0 lời gọi Gemini, không trả Lời giải thích
        R2-->>UI: Trả Mức an toàn "nguy hiểm" + Mục gây ra (no-store)
        UI-->>UI: Hiện màn liên hệ bác sĩ / 115
    else Phiên KHÔNG "nguy hiểm"
        SC-->>R2: Mức an toàn từng Mục + cờ câu có Cụm phủ định
        Note over R2: Chuyển sang luồng ghép Đoạn soạn sẵn (xem file 06)
    end
```

```mermaid
flowchart TD
    MD["Lần khớp Từ khoá nặng (SevereKeyword), không nằm trong cụm ngoại lệ"] --> Q1{"Mệnh đề có Cụm chưa loại trừ (UnresolvedCue) đang hiệu lực?"}
    Q1 -->|"Phủ định kép: luôn có hiệu lực"| NH["Đặt Phiên = nguy hiểm"]
    Q1 -->|"Cụm nghi ngờ không nằm trong phạm vi phủ định"| NH
    Q1 -->|"Không, hoặc cụm nghi ngờ đã bị phủ định"| Q2{"Từ khoá nằm trong phạm vi một Cụm phủ định (NegationCue)?"}
    Q2 -->|"Có"| GIU["Không nâng mức, giữ nguyên văn kèm hãy hỏi bác sĩ về câu này"]
    Q2 -->|"Không hoặc không rõ"| NH
```