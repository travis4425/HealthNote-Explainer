# 05. Sơ đồ tuần tự: Kiểm an toàn và quy tắc mệnh đề

Sơ đồ thứ nhất mô tả cách **route giải thích** chạy **Bộ kiểm an toàn** (`SafetyChecker`) bằng code thuần trên toàn bộ **Mục** đã dò và **Kết luận chữ**, không tin mức do trình duyệt gửi, kèm kiểm tra **Bảng ngưỡng** lúc khởi động. Sơ đồ thứ hai tóm tắt quy tắc xử lý từng mệnh đề có **Từ khoá nặng** (`SevereKeyword`).
Liên quan: INV-4, INV-5, E02-REQ-14, E02-REQ-22; ADR 0001, ADR 0006.

```mermaid
sequenceDiagram
    participant UI as Giao diện (Next.js)
    participant R2 as route giải thích
    participant SC as Bộ kiểm an toàn (SafetyChecker)
    participant TT as Bảng ngưỡng (ThresholdTable)

    Note over R2,TT: Lúc khởi động: nếu Bảng ngưỡng lỗi thì Máy chủ từ chối khởi động
    Note over UI,R2: Giới hạn IP, DISABLE_API và trần 4 MB áp như file 04

    UI->>R2: HTTPS POST toàn bộ Mục đã dò + Kết luận chữ (không tin mức trình duyệt)
    R2->>SC: Kiểm an toàn toàn Phiên
    SC->>TT: Tra ngưỡng & đơn vị hợp lệ

    loop Từng Mục đã dò
        alt Giá trị không phải số và phiếu in cờ
            SC->>SC: Xếp mức theo cờ in trên phiếu
        else Giá trị không phải số và không có cờ
            SC->>SC: Mục = "không xác định"
        else Có ngưỡng nguy hiểm in trên phiếu
            SC->>SC: Dùng ngưỡng in trên phiếu thay Bảng ngưỡng
        else Tên và đơn vị khớp một dòng Bảng ngưỡng
            SC->>SC: Dùng ngưỡng của dòng đó, không quy đổi đơn vị
        else Không khớp tên hoặc đơn vị
            SC->>SC: Mục = "không xác định"
        end
        SC->>SC: Chạm hoặc vượt ngưỡng nguy hiểm thì "nguy hiểm", ngược lại so khoảng in trên phiếu: "bình thường" hoặc "lệch"
    end

    loop Từng mệnh đề có Từ khoá nặng trong Kết luận chữ
        alt Có Cụm chưa loại trừ (thắng Cụm phủ định)
            SC->>SC: Nâng Mức an toàn Phiên = "nguy hiểm"
        else Chỉ có Cụm phủ định
            SC->>SC: Không nâng mức, đánh dấu hiện nguyên văn kèm "hãy hỏi bác sĩ về câu này"
        else Không có cụm nào
            SC->>SC: Nâng Mức an toàn Phiên = "nguy hiểm"
        end
    end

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
    MD["Mệnh đề có Từ khoá nặng (SevereKeyword)"] --> Q1{"Có Cụm chưa loại trừ (UnresolvedCue)?"}
    Q1 -->|"Có (thắng Cụm phủ định)"| NH["Đặt Phiên = nguy hiểm"]
    Q1 -->|"Không"| Q2{"Có Cụm phủ định (NegationCue)?"}
    Q2 -->|"Có"| GIU["Không nâng mức; giữ nguyên văn + hãy hỏi bác sĩ về câu này"]
    Q2 -->|"Không"| NH
```
