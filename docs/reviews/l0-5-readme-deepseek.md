# DeepSeek review — l0-5-readme

Model: deepseek-chat. Diff so với: origin/main. 2 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 1620 (cache 512), ra 139. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- `ENABLE_CAPTURE=0` ở Production có thực sự được enforce trong code (ví dụ chặn route capture/upload) hay chỉ là cấu hình thủ công trên Vercel?
- Có route/API nào log hoặc lưu ảnh phiếu khi `ENABLE_CAPTURE` bật ở preview không?
- `vercel.json` có cần khai báo `regions`/`functions` để khớp checklist `sin1` không, hay chỉ dựa vào cấu hình giao diện?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | `ENABLE_CAPTURE=0` ở Production có thực sự được enforce trong code (ví dụ chặn route capture/upload) hay chỉ là cấu hình thủ công trên Vercel? | Có, ở code | `captureAllowed` trong lib/server/env.ts chỉ true khi ENABLE_CAPTURE=1 và không chạy trên Vercel; route chưa có, kiểm lại ở E01-S1. |
| K2 | Có route/API nào log hoặc lưu ảnh phiếu khi `ENABLE_CAPTURE` bật ở preview không? | Chưa áp dụng | Chưa có route chụp; ngoài phạm vi PR tài liệu này. |
| K3 | `vercel.json` có cần khai báo `regions`/`functions` để khớp checklist `sin1` không, hay chỉ dựa vào cấu hình giao diện? | Để sau | Chỉ ghi framework theo yêu cầu; vùng sin1 vẫn theo checklist L0-5, có thể thêm `regions` khi làm. |
