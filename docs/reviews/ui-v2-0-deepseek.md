# DeepSeek review — ui-v2-0

Model: deepseek-chat. Diff so với: origin/main. 14 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 38871 (cache 640), ra 175. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- `format()` trong `@/i18n` có thay thế đúng placeholder `{n}`/`{label}` và không ném lỗi khi `labels[current]` là undefined (ví dụ step 'danger' không nằm trong `tabs`) không?
- `LANG_NAMES` trong `@/i18n` có chứa đủ 5 ngôn ngữ (vi/en/es/ja/zh) để `AppHeader` không render undefined không?
- `next/font/google` có tải được Be_Vietnam_Pro/Noto_Sans_JP/Noto_Sans_SC lúc build trong môi trường CI/offline không (nếu không, build sẽ fail)?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | `format()` trong `@/i18n` có thay thế đúng placeholder `{n}`/`{label}` và không ném lỗi khi `labels[current]` là undefined (ví dụ step 'danger' không nằm trong `tabs`) không? | Sai | `format` thay đủ `{n}`,`{label}`; bước danger không render StepProgress (ReadFlow bọc `step !== "danger"`), còn lại đều nằm trong `tabs`. |
| K2 | `LANG_NAMES` trong `@/i18n` có chứa đủ 5 ngôn ngữ (vi/en/es/ja/zh) để `AppHeader` không render undefined không? | Sai | `LANG_NAMES` là `Record<Lang,string>` đủ 5 ngôn ngữ (i18n/index.ts), typecheck bắt thiếu. |
| K3 | `next/font/google` có tải được Be_Vietnam_Pro/Noto_Sans_JP/Noto_Sans_SC lúc build trong môi trường CI/offline không (nếu không, build sẽ fail)? | Đúng một phần | CI và Vercel build xanh (có mạng). Build offline sẽ lỗi: chấp nhận, ghi trong PR. |
