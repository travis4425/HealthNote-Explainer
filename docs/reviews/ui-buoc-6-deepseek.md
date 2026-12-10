# DeepSeek review — ui-buoc-6

Model: deepseek-reasoner. Diff so với: origin/main. 13 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 49082 (cache 512), ra 10085. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 82] docs/ui/i18n.js:171** — Chọn zh/es/ja vẫn ra giao diện tiếng Việt, nút vẫn báo đang chọn
   - Kịch bản: Người Nhật bấm 日本語: trang tải lại với ?lang=ja, STRINGS không có khoá ja nên mọi chuỗi rơi về tiếng Việt, nhưng aria-pressed của nút 日本語 = true và trang 07 lại ghi 'bản dịch zh/es/ja chưa có người bản ngữ rà soát' (ngụ ý đã có bản dịch). Người dùng không đọc được tiếng Việt coi như bị chặn ở màn 1, đồng thời nội dung công bố ở trang 07 sai.
   - Sửa: Thêm từ điển zh/es/ja, hoặc ẩn/vô hiệu 3 nút này và sửa câu lim.3 cho khớp thực tế.
2. **[TRUNG 72] docs/ui/05-giai-thich.html:21** — Triglycerid đã dò lại không xuất hiện ở màn Giải thích nhưng màn Câu hỏi gán nguồn
   - Kịch bản: Màn 03 có dòng Triglycerid 1,9 mmol/L (đánh dấu độ tin cậy thấp) và người dùng bấm 'Tôi đã dò lại'; sang màn 05 không có thẻ nào cho Triglycerid, nhưng màn 06 lại hỏi về nó và ghi 'Nguồn: MedlinePlus' — một nguồn chưa từng được kiểm cho chỉ số này, trái nguyên tắc 'không nguồn thì nói không có nguồn' và làm rơi một chỉ số người dùng đã xác nhận.
   - Sửa: Thêm thẻ Triglycerid ở màn 05 (trạng thái có nguồn hoặc không nguồn) và sinh dòng nguồn ở màn 06 từ đúng trạng thái đó.

## Cần kiểm tra ngoài diff

- Trong bản React thật (bước 9), nút 'Bắt đầu' ở màn 01 có được bật khi tick ô 18 tuổi không (mock hiện không có JS nào bật nút này)?
- Logic kiểm ngưỡng nguy hiểm (ví dụ kali 6,8 → màn 04) nằm ở module nào và có test cho giá trị đúng bằng biên dưới/biên trên của ngưỡng không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | Bản mẫu: chọn zh/es/ja vẫn ra tiếng Việt, nút vẫn báo đang chọn | Đúng (chỉ ở bản mẫu HTML) | `i18n.js` chỉ có vi, en và cố ý rơi về vi. Không ảnh hưởng sản phẩm (INV-12, bảng ngôn ngữ 5 thứ tiếng làm ở bước 9), nhưng bản mẫu đang hiển thị sai trạng thái. Đã sửa: nút ngôn ngữ chưa có bản dịch bị tắt và không báo đang chọn; màn 01 có ghi chú; câu lim.3 ở màn 07 nói rõ bản mẫu chỉ có vi, en |
| 2 | Triglycerid có ở màn 03 và 06 (kèm "Nguồn: MedlinePlus") nhưng không có ở màn 05 | Đúng | Bản mẫu mâu thuẫn: Mục đã dò không được bỏ ở màn giải thích, và màn câu hỏi không được ghi nguồn khi màn giải thích không có. Đã sửa theo hợp đồng `explain` ở thiết kế bước 7: phiếu không in khoảng tham chiếu nên Triglycerid là "không xác định" (`reason: unknown_level`, không có lời giải thích). Màn 05 thêm thẻ "không xác định"; màn 06 bỏ dòng "Nguồn: MedlinePlus" của Triglycerid |
| K1 | Nút "Bắt đầu" có bật khi tick ô 18 tuổi | Ngoài phạm vi bản mẫu | E01-REQ-24 làm ở bước 9 (E01), có test |
| K2 | Logic ngưỡng nằm ở đâu, có test biên | Đã có ở bước 7 | `lib/safety` (01-architecture AD-5, AD-6); test biên ở 04-bang-nguong mục 6 |