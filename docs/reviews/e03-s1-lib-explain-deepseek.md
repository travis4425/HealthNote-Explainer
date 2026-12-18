# DeepSeek review — e03-s1-lib-explain

Model: deepseek-reasoner. Diff so với: main. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 9421 (cache 640), ra 18666. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 78] lib/explain/direction.ts:27** — Giá trị bound '≤'/'≥' tại ngưỡng strict bị trả in_range
   - Kịch bản: refRange '< 5,2' (strict) với value '≤ 5,2' (op '<='): min=-Inf nên check strict theo min không kích hoạt, max<=high nên trả 'in_range' dù giá trị có thể bằng 5,2 (vượt ngưỡng → high). Tương tự refRange '> 1,0' với value '≥ 1,0' trả in_range thay vì low.
   - Sửa: Thêm điều kiện strict cho max===range.high (khi op khác '<') và min===range.low (khi op khác '>') trong directionFromReading, kèm test bound tại biên strict.

## Cần kiểm tra ngoài diff

- normalizeUnit có xử lý an toàn khi nhận null (item.unit=null nhưng refRange.unit có giá trị) không?
- parseRange có thể trả về range với cả low và high đều undefined (khiến directionFromReading trả 'in_range' cho mọi giá trị số) không?
- parseValue với '≤ 5,2'/'≥ 1,0' có trả kind='bound' với op '<='/'≥' (hoặc input nào tạo op '<=') không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/explain/direction.ts:27 Giá trị bound '≤'/'≥' tại ngưỡng strict bị trả in_range | Đúng, một phần | '≤ 5,2' so với '< 5,2' có thể nằm đúng ngưỡng nên không nên đoán; trả null (no_direction → hỏi bác sĩ). Đã sửa và thêm test; trường hợp ngưỡng không chặt vẫn in_range |
| K1 | normalizeUnit có xử lý an toàn khi nhận null (item.unit=null nhưng refRange.unit có giá trị) không? | Không đúng | `normalizeUnit(null)` trả chuỗi rỗng (`unit ?? ""`) |
| K2 | parseRange có thể trả về range với cả low và high đều undefined (khiến directionFromReading trả 'in_range' cho mọi giá trị số) không? | Không đúng | `parseRange` luôn dựng low hoặc high hoặc cả hai, nếu không thì trả null |
| K3 | parseValue với '≤ 5,2'/'≥ 1,0' có trả kind='bound' với op '<='/'≥' (hoặc input nào tạo op '<=') không? | Không đúng | Toán tử hợp lệ chỉ `<=`, `>=`, `<`, `>`; test cũ bao các ca này |
