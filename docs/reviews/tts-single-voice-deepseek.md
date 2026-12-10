# DeepSeek review — tts-mot-giong

Model: deepseek-reasoner. Diff so với: HEAD. 5 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 32320 (cache 512), ra 21924. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[CAO 75] docs/design/05-critical-keywords.md:59** — Nhãn K11 nhận đối chiếu "leaking aortic aneurysm" nhưng cụm chỉ có "ruptured"
   - Kịch bản: Phiếu ghi "leaking aortic aneurysm" (hoặc "phình động mạch chủ dò") — WSAC Standard 1, phải báo ngay — không khớp cụm nào của K11 nên Phiên ra bình thường/không xác định, bỏ sót nguy hiểm; tương tự nhãn K01 nêu "cerebral tumour" nhưng danh sách K01 không có "tumour"/"u não".
   - Sửa: Thêm cụm "leaking"/"dò, rò" cho K11 (và "tumour, u não" cho K01), hoặc bỏ câu khẳng định đối chiếu ở nhãn.
2. **[TRUNG 72] docs/design/03-security.md:99** — Hạn mức tts 60/IP/giờ không tính lại khi mỗi request đọc được 1500 ký tự
   - Kịch bản: AD-10 giữ nguyên 60 lời gọi tts/IP/giờ nhưng hợp đồng mới cho mỗi request tới ~5000 byte SSML (conclusion 1500 ký tự/phần, tối đa 6 phần), nên trần chi phí mỗi IP mỗi giờ tăng hàng chục lần mà C3 vẫn xếp "low"; người dùng đọc phiếu 4 trang bị chia nhiều request cũng dễ chạm 429 và rơi khỏi giọng Cloud.
   - Sửa: Tính lại trần ký tự/giờ theo IP (hoặc hạ số lời gọi tts) và ghi con số mới vào AD-10/C3 trước khi xếp "low".

## Cần kiểm tra ngoài diff

- Bộ lọc đầu ra (ADR 0005, lib/filter) có chặn câu Kết luận hợp lệ chứa Từ khoá nặng bị phủ định (ví dụ "không thấy tế bào ác tính") khiến route TTS trả 422 và người dùng không nghe được Kết luận không?
- Bảng ngôn ngữ/thông báo riêng tư đã được sửa để nói giá trị so với phiếu và Kết luận chữ được gửi tới Google Cloud TTS (INV-10 đã sửa) chưa?
- Giao diện đã có cơ chế chia Kết luận dài thành nhiều request TTS và phát nối tiếp âm thanh (không quá 6 phần, SSML ≤ 5000 byte) chưa?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | K11 ghi khớp "leaking aortic aneurysm" nhưng danh sách chỉ có cụm "vỡ / ruptured" | Đúng | Nhãn sửa thành "cùng khái niệm; cụm leaking / rò chưa có trong danh sách, chờ Travis". Thêm cụm là đổi danh sách đã duyệt nên để Travis quyết |
| 2 | Giới hạn `tts` 60 lượt mỗi IP không tính theo số ký tự, mà mỗi lượt có thể đọc 1500 ký tự | Đúng | Thêm hạn mức 20.000 ký tự đọc mỗi IP mỗi giờ (AD-10, 02-api, 03 C3, NFR-5), kèm test `429` |
| K1 | Bộ lọc đầu ra chặn câu Kết luận có Từ khoá nặng bị phủ định | Sai | Bộ lọc đầu ra chỉ chặn mẫu liều thuốc (ADR 0005), không xét Từ khoá nặng |
| K2 | Thông báo riêng tư nói giá trị và Kết luận chữ tới Google TTS | Đúng là thiếu | Thêm vào checklist trước khi công khai link (03 mục 6) |
| K3 | Giao diện chia Kết luận dài thành nhiều request | Chưa có code | Đã ghi ở 02-api mục 3.3; làm ở bước 9 (E04) |