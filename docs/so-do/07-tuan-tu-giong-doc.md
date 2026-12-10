# 07. Sơ đồ tuần tự: Giọng đọc (TTS) và dự phòng trình duyệt

Sơ đồ mô tả luồng phát âm thanh chỉ khi người dùng bấm nghe (không tự phát). Một giọng **Google Cloud TTS** đọc mọi phần: Đoạn soạn sẵn, giá trị so với phiếu và Kết luận chữ. **route TTS** dựng câu, chạy lại **Bộ lọc đầu ra** (`OutputFilter`) trên mọi câu trước khi escape SSML, hạ cao độ `-1 semitone` rồi gọi Google Cloud TTS. Giọng trình duyệt cục bộ (`localService === true`) chỉ là dự phòng khi Cloud TTS lỗi.
Liên quan: INV-10, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-09, E04-REQ-10, E04-REQ-11; ADR 0003, ADR 0005; thiết kế bước 7 (`docs/thiet-ke/01-architecture.md` AD-10, AD-11, `docs/thiet-ke/02-api.md` mục 3.3).

```mermaid
sequenceDiagram
    actor BN as Bệnh nhân
    participant UI as Giao diện (Next.js)
    participant R3 as route TTS
    participant OF as Bộ lọc đầu ra (OutputFilter)
    participant TTS as Google Cloud TTS (bậc trả phí)
    participant BR as Giọng trình duyệt (Web Speech API)

    BN->>UI: Bấm nút nghe (không tự phát)
    UI->>R3: HTTPS POST các phần: mã Đoạn soạn sẵn, giá trị so với phiếu (mỗi chuỗi tối đa 40 ký tự), Kết luận chữ như đang hiện (tối đa 1500 ký tự), mã thông điệp nguy hiểm
    Note over UI,R3: Phiên nguy hiểm chỉ gửi mã thông điệp nguy hiểm. Kết luận dài: Giao diện chia theo câu thành nhiều request

    alt Mã lạ, trường lạ, chuỗi quá dài, SSML quá 5000 byte
        R3-->>UI: 400, 0 lời gọi Cloud TTS (no-store)
    else Vượt giới hạn IP (60 lời gọi hoặc 20.000 ký tự mỗi giờ)
        R3-->>UI: 429, 0 lời gọi Cloud TTS (no-store)
    else Hợp lệ
        R3->>R3: Dựng câu từ data/ và bảng ngôn ngữ, ghép giá trị so với phiếu, giữ nguyên Kết luận chữ
        R3->>OF: Chạy lại Bộ lọc đầu ra trên mọi câu, kể cả chuỗi của người dùng
        alt Khớp Bộ lọc đầu ra
            OF-->>R3: Chặn (chỉ log mã luật)
            R3-->>UI: 422, từ chối phát (no-store)
            UI-->>BN: Không phát âm thanh
        else An toàn
            R3->>R3: Escape đủ 5 ký tự đặc biệt của SSML (02-api mục 3.3), pitch -1 semitone, không log văn bản đọc
            R3->>TTS: Gửi SSML theo ngôn ngữ đã chọn
            alt Google Cloud TTS thành công
                TTS-->>R3: Dữ liệu âm thanh
                R3-->>UI: Trả âm thanh MP3 (Cache-Control: no-store, không lưu)
                UI-->>BN: Phát âm thanh bằng một giọng Cloud TTS cho mọi phần
            else Dịch vụ TTS lỗi, quá hạn, hoặc DISABLE_API (503)
                R3-->>UI: Báo lỗi TTS (no-store)
                UI->>BR: Dự phòng: tìm giọng đúng ngôn ngữ có localService === true
                alt Có giọng cục bộ
                    BR-->>BN: Phát các phần đó bằng giọng trình duyệt trên máy
                else Không có giọng localService === true
                    UI-->>BN: Ẩn nút nghe và nói lý do
                end
            end
        end
    end
```
