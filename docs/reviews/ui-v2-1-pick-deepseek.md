# DeepSeek review — ui-v2-1-pick

Model: deepseek-chat. Diff so với: origin/main. 8 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 19374 (cache 640), ra 382. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 75] app/_components/ShootScreen.tsx:95** — Nút chọn mẫu nhanh đổi ngôn ngữ app không mong muốn
   - Kịch bản: Người dùng đang ở tiếng Việt bấm thẻ nhanh vi-03 (to: "ja") để chọn mẫu; onClick gọi p.onLang("ja") nên toàn bộ UI đổi sang tiếng Nhật, trong khi nhãn chip lại ghi "Phiếu tiếng Việt → đọc bằng tiếng Nhật" — người dùng không chủ động đổi ngôn ngữ và mất ngôn ngữ đã chọn.
   - Sửa: Tách hành vi: chỉ đổi ngôn ngữ khi người dùng bấm nút riêng, hoặc đổi nhãn thành hành động rõ ràng ("Chọn và đọc bằng tiếng Nhật") và giữ lựa chọn ngôn ngữ của người dùng.

## Cần kiểm tra ngoài diff

- SAMPLE_IDS trong lib/types.ts có đúng 31 id (19 vi, 6 en, 6 ja) khớp với fixtures và SAMPLE_IMAGES không?
- Các fixture vi-11..vi-19, en-06, ja-06 có trường expectedSafety hợp lệ (normal/abnormal/critical) và items không rỗng không?
- LANG_NAMES trong i18n có đủ khoá cho vi/en/ja (và zh/es) để không trả undefined khi render chip không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | app/_components/ShootScreen.tsx:95 Nút chọn mẫu nhanh đổi ngôn ngữ app không mong muốn | Sai | Thẻ vi-03 đổi sang tiếng Nhật là yêu cầu của Travis; hai thẻ kia không đổi ngôn ngữ. |
| K1 | SAMPLE_IDS trong lib/types.ts có đúng 31 id (19 vi, 6 en, 6 ja) khớp với fixtures và SAMPLE_IMAGES không? | Đúng | Test catalog kiểm 31 id, 19/6/6, mỗi id có ảnh. |
| K2 | Các fixture vi-11..vi-19, en-06, ja-06 có trường expectedSafety hợp lệ (normal/abnormal/critical) và items không rỗng không? | Đúng | Test catalog kiểm expectedSafety hợp lệ cho mọi id. |
| K3 | LANG_NAMES trong i18n có đủ khoá cho vi/en/ja (và zh/es) để không trả undefined khi render chip không? | Đúng | LANG_NAMES đủ 5 ngôn ngữ. |
