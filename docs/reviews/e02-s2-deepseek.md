# DeepSeek review — e02-s2

Model: deepseek-reasoner. Diff so với: main. 17 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 36389 (cache 512), ra 47118. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[CAO 72] app/_components/ReadFlow.tsx:106** — Cảnh báo "không kiểm được ngưỡng" chỉ hiện khi có mục critical
   - Kịch bản: Phiếu có giá trị không xác định được ngưỡng nguy hiểm (vd K+ ghi "> 6,4" nằm sát ngưỡng, kết quả định tính không cờ, đơn vị lạ...) → analyzeSession trả sessionLevel 'unknown' nhưng app chỉ hiện 'Đã kiểm xong. Phần giải thích sẽ có ở bản sau' và KHÔNG hiện thông điệp dgUnknown, vì danh sách unknown chỉ được render trong DangerScreen (chỉ mở khi critical). Người dùng tưởng mọi thứ đã an toàn dù thực ra chưa kiểm được.
   - Sửa: Hiển thị các mục level 'unknown' kèm t.dgUnknown trên màn dò lại bất cứ khi nào explained.level là 'unknown', không chỉ trong màn nguy hiểm.

## Cần kiểm tra ngoài diff

- Item.specimen có thể nhận giá trị 'serum'/'plasma' không? Nếu có, classifyItem chỉ áp bảng ngưỡng khi specimen là 'blood'/'unknown' nên giá trị nguy hiểm của mẫu huyết thanh/huyết tương sẽ không bị đánh dấu critical.
- ReviewScreen có cho sửa giá trị và có cập nhật ngược vào result.items không? explain() và dangerRows dùng result.items gốc, nên nếu người dùng sửa (dò lại) mà result không đổi thì phân loại nguy hiểm dựa trên giá trị OCR sai.
- Endpoint /api/v1/explain có tồn tại và trả đúng khuôn {sessionLevel, items, causes?} mà parseExplainResponse yêu cầu không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | app/_components/ReadFlow.tsx:106 Cảnh báo "không kiểm được ngưỡng" chỉ hiện khi có mục critical | Đúng | Mục "không xác định" chỉ hiện ở màn nguy hiểm. Đã hiện cảnh báo và tên các Mục đó ở màn không nguy hiểm. |
| K1 | Item.specimen có thể nhận giá trị 'serum'/'plasma' không? Nếu có, classifyItem chỉ áp bảng ngưỡng khi specimen là 'blood'/'unknown' nên giá trị nguy hiểm của mẫu huyết thanh/huyết tương sẽ không bị đánh dấu critical. | Sai | `SpecimenSchema` chỉ có blood, urine, other, unknown. |
| K2 | ReviewScreen có cho sửa giá trị và có cập nhật ngược vào result.items không? explain() và dangerRows dùng result.items gốc, nên nếu người dùng sửa (dò lại) mà result không đổi thì phân loại nguy hiểm dựa trên giá trị OCR sai. | Hoãn | Chưa có chỗ sửa giá trị (dò lại là E01-S3); khi làm, explain phải gửi bảng đã sửa (INV-6). Ghi vào #18. |
| K3 | Endpoint /api/v1/explain có tồn tại và trả đúng khuôn {sessionLevel, items, causes?} mà parseExplainResponse yêu cầu không? | Đúng, đang làm | Route explain là phần (c) cùng PR; có test khuôn response. |
