# DeepSeek review — adr0007-3-du-an

Model: deepseek-chat. Diff so với: origin/main. 2 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 28442 (cache 512), ra 215. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- Trong 01-architecture.md mục 9, câu 'cả hai đường gọi ngoài (đọc ảnh, viết lại, TTS)' vẫn nhắc TTS dù ADR 0007 đã bỏ route tts — đây có phải là tài liệu còn sót tham chiếu TTS cần sửa không?
- Có tài liệu/CI script nào khác (ngoài 2 file trong diff) còn tham chiếu dự án Gemini `eval` hoặc biến môi trường khoá `eval` cần đổi sang `local` không?
- Việc gộp `eval` vào `local` có làm xung đột hạn mức RPD 20 khi CI chạy đồng thời với eval:batch trên cùng máy Travis (cùng dự án `local`) không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | Trong 01-architecture.md mục 9, câu 'cả hai đường gọi ngoài (đọc ảnh, viết lại, TTS)' vẫn nhắc TTS dù ADR 0007 đã bỏ route tts — đây có phải là tài liệu còn sót tham chiếu TTS cần sửa không? | Đúng, đã sửa | Còn sót "TTS" ở 01-architecture.md; đã bỏ, câu nay nêu hai đường (đọc ảnh, viết lại). |
| K2 | Có tài liệu/CI script nào khác (ngoài 2 file trong diff) còn tham chiếu dự án Gemini `eval` hoặc biến môi trường khoá `eval` cần đổi sang `local` không? | Không | Đã grep docs/adr, docs/design, docs/giao-viec, README: không còn tham chiếu `eval` làm dự án Gemini (`.env.example` chỉ có một `GEMINI_API_KEY`). Biên bản soát cũ giữ nguyên vì là lịch sử. |
| K3 | Việc gộp `eval` vào `local` có làm xung đột hạn mức RPD 20 khi CI chạy đồng thời với eval:batch trên cùng máy Travis (cùng dự án `local`) không? | Sai về CI | CI dùng khoá `ci` (GitHub secret), không dùng `local`. Xung đột thật chỉ giữa thử trên máy và `eval:batch`, đã ghi trong ADR mục 1: ngày chạy lô không dùng `local` cho việc khác. |
