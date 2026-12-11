# DeepSeek review — e02-s3

Model: deepseek-reasoner. Diff so với: main. 20 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 47134 (cache 512), ra 50739. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 72] lib/safety/conclusion.ts:96** — Dấu chấm không kèm khoảng trắng làm gộp mệnh đề, phủ định lan sang câu sau
   - Kịch bản: Kết luận do mô hình trích ra không có space sau dấu chấm, ví dụ "Không thấy hạch. Ung thư biểu mô": bộ tách chỉ cắt ở `\.(?=\s|$)` nên hai câu nhập làm một; "ung thư" ở câu sau rơi vào phạm vi phủ định của "không thấy" và bị coi là verbatim, khiến Phiên không bị nâng nguy hiểm (bỏ sót tổn thương ác tính).
   - Sửa: Tách ở mọi dấu chấm trừ khi nằm giữa hai chữ số (ví dụ `\.(?!\d)|(?<!\d)\.`), không phụ thuộc khoảng trắng theo sau.

## Cần kiểm tra ngoài diff

- ExplainRequestSchema có giới hạn độ dài/tổng ký tự của conclusions[].text không, vì phân tích regex trên văn bản lớn có thể tốn O(n²) và treo request?
- analyzeSession có trả về causes (kiểu "item") cho phiên không-critical (abnormal/unknown) không, vì nếu có thì DangerScreen sẽ gắn nhãn "Nguy hiểm" cho các mục chỉ bất thường khi phiên bị nâng do Kết luận?
- withGuard có log nội dung request/data (nay gồm văn bản Kết luận y tế) khi lỗi hoặc validation thất bại không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/safety/conclusion.ts:96 Dấu chấm không kèm khoảng trắng làm gộp mệnh đề, phủ định lan sang câu sau | Đúng | Dấu chấm dính chữ ("hạch.Ác tính") không cắt mệnh đề nên phủ định lan sang câu sau, có thể bỏ sót. Đã cắt khi sau dấu chấm là chữ cái, sửa 05 mục 2 bước 3, thêm test; "5.8" vẫn nguyên. |
| K1 | ExplainRequestSchema có giới hạn độ dài/tổng ký tự của conclusions[].text không, vì phân tích regex trên văn bản lớn có thể tốn O(n²) và treo request? | Sai | Schema giới hạn 4 Kết luận × 4000 ký tự; test hiệu năng 4×4000 dưới 500 ms. |
| K2 | analyzeSession có trả về causes (kiểu "item") cho phiên không-critical (abnormal/unknown) không, vì nếu có thì DangerScreen sẽ gắn nhãn "Nguy hiểm" cho các mục chỉ bất thường khi phiên bị nâng do Kết luận? | Sai | `causes` kiểu item chỉ có ở Mục critical; Mục chỉ lệch không bị gắn nhãn Nguy hiểm. |
| K3 | withGuard có log nội dung request/data (nay gồm văn bản Kết luận y tế) khi lỗi hoặc validation thất bại không? | Sai | `log()` chỉ nhận trường cho phép (AD-8), guard không log thân; test FAKE_MARK ở route explain. |
