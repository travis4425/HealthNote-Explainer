# 06. Sơ đồ tuần tự: Ghép Đoạn soạn sẵn lúc chạy và sinh nội dung lúc xây

Sơ đồ (a) mô tả luồng lúc chạy sau khi **Phiên** không ở mức `"nguy hiểm"`: **Mục** được ghép từ **Đoạn soạn sẵn** (`PrewrittenText`) qua tra mã **Kho nguồn** (`SourceLibrary`), còn **Kết luận chữ** không có **Từ khoá nặng** mới gửi Gemini viết lại và qua **Bộ lọc đầu ra** (`OutputFilter`). Sơ đồ (b) mô tả quy trình lúc xây và kiểm duyệt **Đoạn soạn sẵn** trước khi phát hành.
Liên quan: INV-3, INV-7, INV-8, INV-12, E03-REQ-05, E03-REQ-10, E03-REQ-12, E03-REQ-14; ADR 0004, ADR 0005, ADR 0006.

```mermaid
sequenceDiagram
    participant R2 as route giải thích
    participant EXP as Bộ ghép Lời giải thích
    participant SL as Kho nguồn (SourceLibrary)
    participant PW as Đoạn soạn sẵn (PrewrittenText)
    participant GM as Gemini API (bậc trả phí)
    participant OF as Bộ lọc đầu ra (OutputFilter)
    participant LANG as Bảng ngôn ngữ (5 ngôn ngữ)
    participant UI as Giao diện (Next.js)

    Note over R2,UI: (a) Lúc chạy sau khi Phiên KHÔNG "nguy hiểm"

    loop Từng Mục đã dò
        R2->>EXP: Tra mã đoạn theo tên Mục đã dò
        EXP->>SL: Khớp tên Mục
        alt Khớp đúng 1 đoạn và mức là "bình thường" hoặc "lệch"
            EXP->>PW: Lấy Đoạn soạn sẵn theo hướng (cao / thấp / trong khoảng) & ngôn ngữ
            EXP->>EXP: Code dựng ô "so với phiếu" và ô "nguồn" (URL + ghi nguồn)
        else Không khớp (0) hoặc khớp > 1 đoạn
            EXP->>LANG: Lấy câu "Chưa có nguồn đã kiểm cho chỉ số này, hãy hỏi bác sĩ"
        else Mức an toàn = "không xác định"
            EXP->>LANG: Lấy câu hướng dẫn hỏi bác sĩ (không ép hướng)
        end
    end

    alt Kết luận chữ có câu chứa Cụm phủ định
        EXP->>EXP: Không gửi mô hình, hiện nguyên văn kèm "hãy hỏi bác sĩ về câu này"
    end

    alt Còn phần Kết luận chữ không có Từ khoá nặng
        R2->>GM: Gửi phần Kết luận chữ, yêu cầu khuôn JSON (1 ô kết luận chữ)
        alt Lỗi khuôn JSON, thiếu ô, hoặc quá hạn 25 s
            GM-->>R2: Lỗi / Quá hạn / Sai khuôn
            R2->>LANG: Lấy câu dự phòng từ Bảng ngôn ngữ
        else Trả về JSON hợp lệ
            GM-->>R2: JSON kết luận chữ viết lại
            R2->>OF: Quét Bộ lọc đầu ra (chặn mẫu liều thuốc)
            alt Khớp Bộ lọc đầu ra
                OF-->>R2: Chặn (chỉ log mã luật, không log văn bản)
                R2->>LANG: Thay bằng câu dự phòng từ Bảng ngôn ngữ
            else An toàn
                OF-->>R2: Cho qua
            end
        end
    end

    R2-->>UI: Trả Lời giải thích + Kết luận chữ đã lọc (no-store)
```

```mermaid
flowchart LR
    SL_B["Kho nguồn (tệp tĩnh từ MedlinePlus NLM)"] -->|"15 chỉ số x 3 hướng x 5 ngôn ngữ"| GM_B["Gemini sinh Đoạn soạn sẵn (lúc xây)"]
    GM_B --> PW_B["Tệp Đoạn soạn sẵn (ghi tên mô hình & ngày sinh)"]
    PW_B --> ST_B["Kiểm cấu trúc: mã đoạn Kho nguồn hợp lệ, đủ 3 hướng x 5 ngôn ngữ"]
    PW_B --> OF_B["Bộ lọc đầu ra (quét toàn bộ tệp)"]
    PW_B --> PF_B["promptfoo (0 vi phạm INV-3, không thêm ý ngoài gốc)"]
    ST_B -->|"Đạt"| CM["PR được phép merge (sau deepseek-review --deep)"]
    OF_B -->|"Đạt"| CM
    PF_B -->|"Đạt"| CM
    ST_B -->|"Thiếu"| RED["CI đỏ, chặn merge"]
    OF_B -->|"Vi phạm"| RED
    PF_B -->|"Vi phạm"| RED
```
