# DeepSeek review — ui-v2-3-explain

Model: deepseek-chat. Diff so với: origin/main. 6 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 13029 (cache 640), ra 490. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[CAO 85] app/_components/ExplainScreen.tsx:95** — Nút lưu/đếm câu hỏi bỏ sót thẻ trong khoảng chưa mở
   - Kịch bản: Chỉ số bình thường (inRange) có câu hỏi nhưng chưa bấm 'Xem giải thích' thì `picked` loại thẻ đó, nên nút 'Lưu (count)' không tính câu hỏi và bản in thiếu câu hỏi dù `groups.some(...)` vẫn hiện nút.
   - Sửa: Tính `picked` từ tất cả thẻ có câu hỏi được tick (không phụ thuộc `open`), hoặc chỉ hiện nút khi `count > 0`.
2. **[TRUNG 75] app/_components/ExplainScreen.tsx:95** — Câu hỏi mặc định tick cho mọi thẻ lệch, kể cả khi chưa mở
   - Kịch bản: `isTicked` mặc định `deviant=true` nên câu hỏi của thẻ lệch được tính vào bản in ngay cả khi người dùng chưa xem/đồng ý; người dùng có thể in câu hỏi chưa từng thấy.
   - Sửa: Mặc định không tick (false) hoặc chỉ tính câu hỏi sau khi thẻ được mở và người dùng xác nhận.

## Cần kiểm tra ngoài diff

- `parseRange`/`parseValue` trong `@/lib/safety/parse` có xử lý đúng dấu phẩy thập phân và khoảng một phía không?
- `LevelBadge` có hỗ trợ level 'low'/'high'/'normal'/'unknown' như đang truyền không?
- `QuestionsPrint` có chấp nhận `groups` rỗng hoặc nhóm có `questions` rỗng mà không lỗi không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | app/_components/ExplainScreen.tsx:95 Nút lưu/đếm câu hỏi bỏ sót thẻ trong khoảng chưa mở | Sai | Theo bản mẫu, chỉ câu hỏi của Mục lệch được tick sẵn; Mục trong khoảng đang thu gọn nên câu hỏi chỉ vào danh sách khi người dùng mở và tick. |
| 2 | app/_components/ExplainScreen.tsx:95 Câu hỏi mặc định tick cho mọi thẻ lệch, kể cả khi chưa mở | Sai | Mục lệch luôn hiện mở sẵn (expanded = !inRange), tick mặc định là yêu cầu của mẫu và người dùng bỏ tick được. |
| K1 | `parseRange`/`parseValue` trong `@/lib/safety/parse` có xử lý đúng dấu phẩy thập phân và khoảng một phía không? | Đúng | Đã có test parse khoảng một phía và dấu phẩy; ảnh chụp 5,8 vs < 5,2 đặt chấm đúng. |
| K2 | `LevelBadge` có hỗ trợ level 'low'/'high'/'normal'/'unknown' như đang truyền không? | Đúng | LevelBadge nhận 5 mức: normal, high, low, danger, unknown. |
| K3 | `QuestionsPrint` có chấp nhận `groups` rỗng hoặc nhóm có `questions` rỗng mà không lỗi không? | Đúng | Nút lưu chỉ hiện khi có câu hỏi và bị vô hiệu khi n = 0. |
