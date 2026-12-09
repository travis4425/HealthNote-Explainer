# 07. Sơ đồ tuần tự: Giọng đọc (TTS) và dự phòng trình duyệt

Sơ đồ mô tả luồng phát âm thanh chỉ khi người dùng bấm nghe (không tự phát). **route TTS** tự chạy lại **Bộ lọc đầu ra** (`OutputFilter`) trước khi escape SSML, hạ cao độ `-1 semitone` và gọi Google Cloud TTS; khi dịch vụ lỗi, Giao diện rơi về giọng trình duyệt cục bộ (`localService === true`).
Liên quan: INV-10, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-09, E04-REQ-10, E04-REQ-11; ADR 0003, ADR 0005.

```mermaid
sequenceDiagram
    actor BN as Bệnh nhân
    participant UI as Giao diện (Next.js)
    participant R3 as route TTS
    participant OF as Bộ lọc đầu ra (OutputFilter)
    participant TTS as Google Cloud TTS (bậc trả phí)
    participant BR as Giọng trình duyệt (Web Speech API)

    BN->>UI: Bấm nút nghe (không tự phát)
    UI->>R3: HTTPS POST văn bản đã qua kiểm (Lời giải thích hoặc thông điệp nguy hiểm dựng sẵn)
    R3->>OF: Chạy lại Bộ lọc đầu ra

    alt Khớp Bộ lọc đầu ra
        OF-->>R3: Chặn (chỉ log mã luật)
        R3-->>UI: Từ chối phát (no-store)
        UI-->>BN: Không phát âm thanh
    else An toàn
        R3->>R3: Escape ký tự SSML (dấu nhỏ hơn, dấu &), đặt pitch -1 semitone
        R3->>TTS: Gửi SSML theo ngôn ngữ đã chọn
        alt Google Cloud TTS thành công
            TTS-->>R3: Dữ liệu âm thanh
            R3-->>UI: Trả âm thanh (Cache-Control: no-store, không lưu)
            UI-->>BN: Phát âm thanh
        else Dịch vụ TTS lỗi / quá hạn / DISABLE_API
            TTS-->>R3: Lỗi dịch vụ
            R3-->>UI: Báo lỗi TTS (no-store)
            UI->>BR: Tìm giọng đúng ngôn ngữ có localService === true
            alt Có giọng cục bộ
                BR-->>BN: Phát bằng giọng trình duyệt trên máy
            else Không có giọng localService === true
                UI-->>BN: Ẩn nút nghe và nói lý do
            end
        end
    end
```
