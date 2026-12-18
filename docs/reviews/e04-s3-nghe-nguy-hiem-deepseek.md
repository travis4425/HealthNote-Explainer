# DeepSeek review — e04-s3-nghe-nguy-hiem

Model: deepseek-chat. Diff so với: main. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 4735 (cache 640), ra 133. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- SpeakButton có tự ẩn khi trình duyệt không hỗ trợ speechSynthesis (như logic canSpeak cũ) và có cancel() khi unmount không?
- DangerScreen giờ luôn render SpeakButton kể cả khi rows/unknown/quotes rỗng — có nơi nào gọi DangerScreen với dữ liệu rỗng không?
- DANGER_SPOKEN[lang] có an toàn khi lang ngoài 5 giá trị LANGS (ví dụ từ URL/localStorage) không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | SpeakButton có tự ẩn khi trình duyệt không hỗ trợ speechSynthesis (như logic canSpeak cũ) và có cancel() khi unmount không? | Đúng | SpeakButton ẩn nút khi `isSupported` sai (kèm câu 'không có giọng') và gọi `stop` khi gỡ hoặc đổi ngôn ngữ (SpeakButton.tsx:42,52) |
| K2 | DangerScreen giờ luôn render SpeakButton kể cả khi rows/unknown/quotes rỗng — có nơi nào gọi DangerScreen với dữ liệu rỗng không? | Đúng, chấp nhận | Thông điệp cố định không phụ thuộc Mục; màn nguy hiểm chỉ vào khi mức `critical`, và nút nghe nên luôn có |
| K3 | DANGER_SPOKEN[lang] có an toàn khi lang ngoài 5 giá trị LANGS (ví dụ từ URL/localStorage) không? | Không đúng | `lang` đến từ `detectLang` hoặc lựa chọn trong `LANGS` (ReadFlow.tsx:32-34), kiểu `Lang`; bảng là `Record<Lang,string>` |
