# DeepSeek review — e02-s2

Model: deepseek-reasoner. Diff so với: main. 21 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 40737 (cache 1408), ra 39935. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 76] lib/client/explain.ts:78** — Thiếu test cho các nhánh lỗi/timeout của submitExplain
   - Kịch bản: Khi fetch lỗi mạng, quá hạn (abort) hay response sai khuôn, submitExplain trả kind quyết định người dùng thấy màn nguy hiểm hay nút thử lại; không test nào phủ các nhánh này nên lỗi hồi quy có thể âm thầm ẩn cảnh báo nguy hiểm.
   - Sửa: Thêm test cho submitExplain với fetchImpl giả: res.ok=false, res.json() hỏng, abort/timeout, và response sai khuôn.
2. **[TRUNG 70] app/_components/ReadFlow.tsx:96** — explain() không xoá explained cũ khi lần thử lại thất bại
   - Kịch bản: Sau một lần explain thành công (không critical), người dùng bấm Giải thích lần nữa và lần này lỗi → explained cũ vẫn còn, màn dò lại hiển thị đồng thời khối 'đã kiểm xong' (dữ liệu cũ) và thông báo lỗi + nút thử lại.
   - Sửa: Đặt setExplained(null) ở đầu explain() trước khi gọi submitExplain.

## Cần kiểm tra ngoài diff

- withGuard có tự thêm Cache-Control: no-store và tránh ghi log nội dung request (tên/giá trị chỉ số sức khoẻ) cho route /api/v1/explain không?
- errorKeys/ErrorKind có bao phủ các kind mà submitExplain trả về (NETWORK, TIMEOUT, UPSTREAM_BAD_OUTPUT, BAD_REQUEST, RATE_LIMITED, INTERNAL) để không render thông điệp undefined không?
- ReviewScreen có vô hiệu hoá nút chụp lại/quay lại khi busy không, để một explain chậm không ép step sang 'danger' sau khi người dùng đã rời màn dò lại?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/client/explain.ts:78 Thiếu test cho các nhánh lỗi/timeout của submitExplain | Đúng | Thêm test các nhánh lỗi và quá hạn của `submitExplain`. |
| 2 | app/_components/ReadFlow.tsx:96 explain() không xoá explained cũ khi lần thử lại thất bại | Đúng | `setExplained(null)` ở đầu `explain()`. |
| K1 | withGuard có tự thêm Cache-Control: no-store và tránh ghi log nội dung request (tên/giá trị chỉ số sức khoẻ) cho route /api/v1/explain không? | Sai | Guard thêm no-store và `log()` chỉ nhận trường cho phép; test FAKE_MARK ở route explain. |
| K2 | errorKeys/ErrorKind có bao phủ các kind mà submitExplain trả về (NETWORK, TIMEOUT, UPSTREAM_BAD_OUTPUT, BAD_REQUEST, RATE_LIMITED, INTERNAL) để không render thông điệp undefined không? | Sai | `errorKeys` có nhánh mặc định "generic" cho mọi kind. |
| K3 | ReviewScreen có vô hiệu hoá nút chụp lại/quay lại khi busy không, để một explain chậm không ép step sang 'danger' sau khi người dùng đã rời màn dò lại? | Sai, giữ | Chuyển sang màn nguy hiểm là hướng an toàn; không chặn. |


## Vòng 1 (trước khi có route, cùng PR)
Phát hiện CAO 72 `ReadFlow.tsx:106`: cảnh báo "chưa kiểm được ngưỡng" chỉ hiện ở màn nguy hiểm. **Đúng**, đã sửa (màn không nguy hiểm liệt kê Mục chưa kiểm được). K1 (specimen serum/plasma): **Sai**, `SpecimenSchema` chỉ có blood, urine, other, unknown. K2 (sửa giá trị không cập nhật result): **Hoãn**, chưa có chỗ sửa, dò lại là E01-S3 (#18): explain phải gửi bảng đã sửa (INV-6). K3 (route explain tồn tại): có trong PR này.
