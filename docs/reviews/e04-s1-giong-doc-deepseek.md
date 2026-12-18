# DeepSeek review — e04-s1-giong-doc

Model: deepseek-chat. Diff so với: main. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 12296 (cache 0), ra 186. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- Trong môi trường test, `SpeechSynthesisUtterance` có tồn tại không (nếu có, `createUtterance` trả về instance thật và gán `utterance.voice = voice` có thể ném TypeError khi voice là object giả không phải SpeechSynthesisVoice)?
- `useSyncExternalStore` với `getSnapshot` gọi `isSupported` trả về boolean ổn định; nhưng `subscribe` tạo closure mới mỗi render — có gây re-subscribe liên tục hoặc rò listener `voiceschanged` trong thực tế không?
- `LANGS` trong `@/i18n` có đúng 5 ngôn ngữ khớp `Record<Lang, SpeechMessages>` không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | Trong môi trường test, `SpeechSynthesisUtterance` có tồn tại không (nếu có, `createUtterance` trả về instance thật và gán `utterance.voice = voice` có thể ném TypeError khi voice là object giả không phải SpeechSynthesisVoice)? | Không đúng | Trên trình duyệt thật `voice` là SpeechSynthesisVoice; test dùng `SpeechSynthesisUtterance` giả và pass; kiểm tay iPhone/Android ở #36 |
| K2 | `useSyncExternalStore` với `getSnapshot` gọi `isSupported` trả về boolean ổn định; nhưng `subscribe` tạo closure mới mỗi render — có gây re-subscribe liên tục hoặc rò listener `voiceschanged` trong thực tế không? | Đúng một phần | Đăng ký lại mỗi lần render, không rò (có hàm huỷ); đã bọc `useCallback` |
| K3 | `LANGS` trong `@/i18n` có đúng 5 ngôn ngữ khớp `Record<Lang, SpeechMessages>` không? | Không đúng | `Record<Lang, ...>` ép đủ 5 khoá; typecheck sạch |
