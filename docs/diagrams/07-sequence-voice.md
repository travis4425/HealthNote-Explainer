# 07. Sơ đồ tuần tự: Giọng đọc bằng giọng trình duyệt

Sơ đồ mô tả luồng phát âm thanh chỉ khi người dùng bấm nghe (không tự phát). Không có route hay dịch vụ giọng nào ở máy chủ: **Giao diện** đọc văn bản đang hiện trên màn (đã qua **Bộ lọc đầu ra**) hoặc thông điệp nguy hiểm dựng từ bảng ngôn ngữ, bằng Web Speech API. Chỉ chọn giọng `localService === true` để văn bản không rời máy; ưu tiên giọng nữ theo danh sách tên, đặt `pitch` xấp xỉ hạ một nốt (2^(−1/12)); máy không có giọng cục bộ thì ẩn nút nghe.
Liên quan: INV-10, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-08, E04-REQ-09, E04-REQ-11, E04-REQ-12; ADR 0007 (thay ADR 0003), ADR 0005; `docs/design/01-architecture.md` AD-11.

```mermaid
sequenceDiagram
    actor BN as Bệnh nhân
    participant UI as Giao diện (Next.js)
    participant BR as Giọng trình duyệt (Web Speech API)

    Note over UI,BR: Không có lời gọi mạng nào cho việc đọc
    UI->>BR: Lúc mở màn: liệt kê giọng, lọc đúng ngôn ngữ và localService === true
    alt Không có giọng cục bộ cho ngôn ngữ đã chọn
        UI-->>BN: Ẩn nút nghe và nói lý do (E04-REQ-11)
    else Có giọng cục bộ
        BN->>UI: Bấm nút nghe (không tự phát)
        UI->>UI: Chọn giọng nữ theo danh sách tên (data/voices.json), không có thì giọng cục bộ đầu tiên; lấy văn bản đang hiện hoặc thông điệp nguy hiểm từ bảng ngôn ngữ
        UI->>BR: speak(văn bản, pitch ≈ 0,94, tốc độ đã chọn)
        BR-->>BN: Phát âm thanh trên máy
        BN->>UI: Tạm dừng, tiếp tục hoặc dừng
        UI->>BR: pause / resume / cancel
    end
```
