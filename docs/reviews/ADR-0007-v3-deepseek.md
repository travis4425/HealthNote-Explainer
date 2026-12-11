# DeepSeek review — ADR-0007-v3

Model: deepseek-reasoner. Diff so với: HEAD. 3 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 28311 (cache 512), ra 14026. Đã lọc bỏ 3 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- Bộ đếm "Đọc lại trực tiếp" trừ theo lần bấm hay theo lời gọi Google, và một lần bấm có gồm cả bước viết lại (2 lời gọi) làm vượt ngân sách 16/RPD 20 không?
- Deployment preview dùng khoá Gemini của dự án nào trong bốn dự án, và explain rewrite trên preview có ăn vào RPD của `ci` khiến CI phải "chờ đánh giá" không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | Bộ đếm "Đọc lại trực tiếp" trừ theo lần bấm hay theo lời gọi Google, và một lần bấm có gồm cả bước viết lại (2 lời gọi) làm vượt ngân sách 16/RPD 20 không? | Đúng, đã xử lý | Bộ đếm theo lời gọi Google; lần bấm có viết lại tốn 2; nút tắt khi không đủ. Ghi vào ADR mục 2. |
| K2 | Deployment preview dùng khoá Gemini của dự án nào trong bốn dự án, và explain rewrite trên preview có ăn vào RPD của `ci` khiến CI phải "chờ đánh giá" không? | Đúng, đã xử lý | Preview không có lượt trực tiếp, không dùng khoá `ci`; `ci` chỉ cho lô CI. Ghi vào ADR mục 2. |
