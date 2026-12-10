# 07. Sơ đồ tuần tự: Giọng đọc (TTS) và dự phòng trình duyệt

Sơ đồ mô tả luồng phát âm thanh chỉ khi người dùng bấm nghe (không tự phát). **route TTS** chỉ nhận phần có mã, tự dựng câu từ `data/`, chạy lại **Bộ lọc đầu ra** (`OutputFilter`) trước khi escape SSML, hạ cao độ `-1 semitone` và gọi Google Cloud TTS; khi dịch vụ lỗi, Giao diện rơi về giọng trình duyệt cục bộ (`localService === true`).
Liên quan: INV-10, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-09, E04-REQ-10, E04-REQ-11; ADR 0003, ADR 0005; thiết kế bước 7 (`docs/thiet-ke/01-kien-truc.md` AD-11, `docs/thiet-ke/02-api.md` mục 3.3). Phần chứa giá trị của người dùng và Kết luận chữ không gửi Cloud TTS.

```mermaid
sequenceDiagram
    actor BN as Bệnh nhân
    participant UI as Giao diện (Next.js)
    participant R3 as route TTS
    participant OF as Bộ lọc đầu ra (OutputFilter)
    participant TTS as Google Cloud TTS (bậc trả phí)
    participant BR as Giọng trình duyệt (Web Speech API)

    BN->>UI: Bấm nút nghe (không tự phát)
    alt Phần có giá trị của người dùng ("so với phiếu") hoặc Kết luận chữ
        UI->>BR: Không gửi máy chủ, tìm giọng đúng ngôn ngữ có localService === true
        alt Có giọng cục bộ
            BR-->>BN: Phát bằng giọng trình duyệt trên máy
        else Không có
            UI-->>BN: Không đọc phần này và nói lý do
        end
    else Phần có mã (mã Đoạn soạn sẵn + hướng, hoặc mã câu trong danh sách cho phép, ví dụ thông điệp nguy hiểm)
        UI->>R3: HTTPS POST danh sách phần có mã (tối đa 6), không có chuỗi tự do
        alt Mã lạ hoặc có trường lạ
            R3-->>UI: 400, 0 lời gọi Cloud TTS (no-store)
        else DISABLE_API bật
            R3-->>UI: 503 DISABLED, 0 lời gọi Cloud TTS (no-store)
            UI->>BR: Dùng giọng cục bộ như nhánh lỗi bên dưới
        else Mã hợp lệ
            R3->>R3: Dựng câu từ data/ và bảng ngôn ngữ
            R3->>OF: Chạy lại Bộ lọc đầu ra
            alt Khớp Bộ lọc đầu ra
                OF-->>R3: Chặn (chỉ log mã luật)
                R3-->>UI: Từ chối phát (no-store)
                UI-->>BN: Không phát âm thanh
            else An toàn
                R3->>R3: Escape ký tự SSML (dấu nhỏ hơn, dấu &), pitch -1 semitone, SSML tối đa 5000 byte
                R3->>TTS: Gửi SSML theo ngôn ngữ đã chọn
                alt Google Cloud TTS thành công
                    TTS-->>R3: Dữ liệu âm thanh
                    R3-->>UI: Trả âm thanh MP3 (Cache-Control: no-store, không lưu)
                    UI-->>BN: Phát âm thanh
                else Dịch vụ TTS lỗi hoặc quá hạn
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
        end
    end
```
