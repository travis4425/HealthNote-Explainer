# DeepSeek review — l0-3a

Model: deepseek-reasoner. Diff so với: feat/l0-1-khung. 11 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 12891 (cache 512), ra 24644. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- ItemSchema cho phép value rỗng hoặc không phải số (chỉ max 200); code kiểm ngưỡng nguy hiểm có coi giá trị không parse được (Number('')=0) là 'unknown' thay vì normal/abnormal/critical không?
- Trường box trong ItemSchema ép hệ toạ độ 0-1 theo thứ tự [x1,y1,x2,y2]; Bộ đọc Gemini có chuẩn hoá từ định dạng 0-1000 [ymin,xmin,ymax,xmax] sang đúng định dạng này trước khi validate không?
- log() ném lỗi khi token không khớp regex; có route nào gọi log() với giá trị lấy từ cấu hình (vd GEMINI_MODEL_READER/TEXT) khiến một request đã thành công bị biến thành 500 không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | ItemSchema cho phép value rỗng hoặc không phải số (chỉ max 200); code kiểm ngưỡng nguy hiểm có coi giá trị không parse được (Number('')=0) là 'unknown' thay vì normal/abnormal/critical không? | Ngoài phạm vi | ItemSchema giữ chuỗi nguyên văn theo 01-architecture mục 6; giá trị không phân tích được là việc của lib/safety (E02-S1), sẽ có test ở đó. |
| K2 | Trường box trong ItemSchema ép hệ toạ độ 0-1 theo thứ tự [x1,y1,x2,y2]; Bộ đọc Gemini có chuẩn hoá từ định dạng 0-1000 [ymin,xmin,ymax,xmax] sang đúng định dạng này trước khi validate không? | Đúng, chuyển sang E01 | Schema theo 02-api: [x, y, w, h] tỉ lệ 0..1. Chuẩn hoá toạ độ Gemini là việc của Bộ đọc (E01-S1). |
| K3 | log() ném lỗi khi token không khớp regex; có route nào gọi log() với giá trị lấy từ cấu hình (vd GEMINI_MODEL_READER/TEXT) khiến một request đã thành công bị biến thành 500 không? | Đúng, đã sửa | log() từng ném khi dòng log sai; nay không ném, chỉ ghi {"code":"LOG_INVALID"} và không lặp lại nội dung sai. Test cập nhật. |
