# 01. Sơ đồ ngữ cảnh hệ thống (C4 mức 1)

Sơ đồ cho thấy các tác nhân bên ngoài, hệ thống **HealthNote** ở trung tâm và các dịch vụ bên ngoài mà hệ thống tương tác lúc chạy hoặc lúc xây. Đường nét đứt biểu thị kết nối chỉ diễn ra lúc xây (chép dữ liệu vào repo), không gọi lúc chạy.
Liên quan: INV-1, INV-2, INV-10, NFR-4, NFR-9; ADR 0001, ADR 0002, ADR 0003, ADR 0004.

```mermaid
flowchart TD
    BN["Bệnh nhân (từ 18 tuổi)"]
    TR["Travis / CI"]
    DG["Người chấm Devpost"]

    HN["HealthNote (Next.js trên Vercel, không giữ trạng thái)"]

    GM["Gemini API (bậc trả phí, không huấn luyện)"]
    TTS["Google Cloud TTS (bậc trả phí, giọng chính)"]
    BR["Giọng trình duyệt (Web Speech API, dự phòng cục bộ)"]
    MP["MedlinePlus (NLM, phạm vi công cộng)"]
    VC["Vercel (hosting & hàm vùng Singapore)"]
    GA["GitHub Actions (CI kiểm thử & đo độ chính xác)"]

    BN -->|"Chụp Ảnh phiếu, Dò lại, xem Lời giải thích, bấm nghe"| HN
    DG -->|"Thử app và xem trang Về độ chính xác"| HN
    TR -->|"Đẩy mã nguồn, chạy kiểm thử trên Bộ phiếu mẫu"| GA

    HN -->|"Gửi Ảnh phiếu & Kết luận chữ (HTTPS POST)"| GM
    HN -->|"Gửi văn bản đã qua kiểm để đọc (HTTPS POST)"| TTS
    HN -->|"Đọc bằng giọng localService === true khi TTS lỗi"| BR
    MP -.->|"Chép đoạn do NLM soạn vào Kho nguồn (chỉ lúc xây)"| HN
    TR -.->|"Lúc xây: sinh Đoạn soạn sẵn từ Kho nguồn (ADR 0006)"| GM

    GA -->|"Chạy lint, test, promptfoo trên Bộ phiếu mẫu"| GM
    VC -->|"Lưu trữ và chạy Máy chủ & Giao diện"| HN
```
