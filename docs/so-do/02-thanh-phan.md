# 02. Sơ đồ thành phần (C4 mức 2)

Sơ đồ mô tả các thành phần bên trong **HealthNote**: Giao diện trên trình duyệt giữ **Phiên** (`Session`) trong bộ nhớ tạm và gọi 3 route Máy chủ qua HTTPS POST với thân JSON (không đưa dữ liệu phiếu vào URL, phản hồi `Cache-Control: no-store`). Máy chủ không có cơ sở dữ liệu hay dịch vụ lưu trữ tệp.
Liên quan: INV-1, INV-4, INV-5, INV-6, INV-8, NFR-4, NFR-5; ADR 0001, ADR 0003, ADR 0004, ADR 0005, ADR 0006.

```mermaid
flowchart LR
    subgraph Browser["Trình duyệt (Giao diện Next.js)"]
        UI["Giao diện người dùng (Next.js)"]
        SS["Bộ nhớ trình duyệt: Phiên (Session), Ảnh phiếu, Mục, Kết luận chữ"]
        BR["Giọng trình duyệt (dự phòng localService === true)"]
        UI <-->|"Đọc / ghi tạm"| SS
        UI -->|"Dự phòng khi TTS lỗi"| BR
    end

    subgraph Server["Máy chủ (Vercel Functions, vùng Singapore, không DB/storage)"]
        R1["route đọc ảnh"]
        R2["route giải thích"]
        R3["route TTS"]

        RL["Giới hạn IP trong bộ nhớ"]
        FLAG["Cờ DISABLE_API"]

        BR_IMG["Bộ đọc ảnh (Reader)"]
        SC["Bộ kiểm an toàn (SafetyChecker)"]
        TT["Bảng ngưỡng (ThresholdTable, tệp tĩnh)"]
        OF["Bộ lọc đầu ra (OutputFilter)"]
        EXP["Bộ ghép Lời giải thích"]
        PW["Đoạn soạn sẵn (PrewrittenText, tệp tĩnh)"]
        SL["Kho nguồn (SourceLibrary, tệp tĩnh)"]
        LANG["Bảng ngôn ngữ (5 ngôn ngữ: vi, en, zh, es, ja)"]

        R1 --> RL
        R2 --> RL
        R3 --> RL
        R1 --> FLAG
        R2 --> FLAG
        R3 --> FLAG

        R1 --> BR_IMG
        R2 --> SC
        SC --> TT
        R2 --> EXP
        EXP --> PW
        EXP --> SL
        EXP --> LANG
        R2 --> OF
        R3 --> OF
        R3 --> LANG
    end

    GM["Gemini API (bậc trả phí)"]
    TTS["Google Cloud TTS (bậc trả phí)"]

    UI -->|"HTTPS POST, thân JSON (1 Ảnh phiếu, chuỗi base64 ≤ 3 triệu ký tự, khoảng 2,2 MB ảnh), Cache-Control: no-store"| R1
    UI -->|"HTTPS POST, thân JSON (toàn bộ Mục đã dò + Kết luận chữ), no-store"| R2
    UI -->|"HTTPS POST, thân JSON (văn bản đã qua kiểm), trả âm thanh no-store"| R3

    BR_IMG -->|"HTTPS POST (ảnh + prompt đọc, huỷ sau 25 s)"| GM
    EXP -->|"HTTPS POST (chỉ Kết luận chữ không có Từ khoá nặng, khuôn JSON)"| GM
    R3 -->|"HTTPS POST (SSML đã escape, pitch -1 semitone)"| TTS
```
