# DeepSeek review — e03-s1-doan-soan-san

Model: deepseek-reasoner. Diff so với: main. 2 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 19536 (cache 640), ra 10668. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- File data/sources.json trong repo có phải là mảng JSON và có đúng 16 phần tử sourceId khớp với các khóa trong data/prewritten/vi.json (test giả định z.array và toHaveLength(16)) không?
- Code nạp prewritten trong app có đọc đúng cấu trúc {phonetic, high/low/in_range} với khóa ngôn ngữ "vi" như test mô tả không?
- Nội dung data/prewritten/vi.json trong repo thực tế có ở dạng Unicode NFC (test kiểm tra ở mức byte) không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | File data/sources.json trong repo có phải là mảng JSON và có đúng 16 phần tử sourceId khớp với các khóa trong data/prewritten/vi.json (test giả định z.array và toHaveLength(16)) không? | Đúng | `data/sources.json` là mảng 16 phần tử; test dữ liệu pass đối chiếu sourceId |
| K2 | Code nạp prewritten trong app có đọc đúng cấu trúc {phonetic, high/low/in_range} với khóa ngôn ngữ "vi" như test mô tả không? | Chưa có | Loader nằm ở lát sau (lib/explain wiring); cấu trúc đã khoá bằng test schema |
| K3 | Nội dung data/prewritten/vi.json trong repo thực tế có ở dạng Unicode NFC (test kiểm tra ở mức byte) không? | Đúng | Test NFC pass trên file thật |
