# DeepSeek review — so-do-buoc-5

Model: deepseek-reasoner. Diff so với: origin/main. 11 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 21163 (cache 512), ra 8766. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 80] docs/diagrams/04-sequence-read-image.md:25** — Trần thân request 4 MB không đủ cho ảnh 3 MB sau base64
   - Kịch bản: Client nén ảnh tối đa 3 MB rồi gửi JSON base64 (phình ~4/3 ≈ 4 MB) + phần bao JSON, nên ảnh hợp lệ cỡ 3 MB bị R1 từ chối vì 'thân request > 4 MB', người dùng không đọc được phiếu.
   - Sửa: Nâng trần server lên ≥ 4,5 MB (hoặc tính cả base64) và giảm giới hạn client xuống ≤ 2,8 MB, ghi rõ trong hợp đồng API.
2. **[TRUNG 72] docs/diagrams/03-deployment.md:24** — Cổng merge đạt dù bỏ qua job an toàn cho PR fork/không đổi AI
   - Kịch bản: PR từ fork hoặc PR không đụng phần AI/Kho nguồn/Đoạn soạn sẵn sẽ không chạy CI_KEY (Bộ phiếu mẫu + promptfoo), nhưng GATE 'mọi job đã chạy đều đạt' vẫn cho merge, nên thay đổi logic an toàn có thể vào prod mà không kiểm '0 bỏ sót nguy hiểm'.
   - Sửa: Bắt buộc chạy CI_KEY (hoặc chặn merge thiếu required check) cho mọi PR chạm Bộ kiểm an toàn/Bảng ngưỡng/route, kể cả fork.

## Cần kiểm tra ngoài diff

- Trường ngưỡng nguy hiểm in trên phiếu (nguongNguyHiemTrenPhieu) có bị người dùng sửa ở màn Dò lại và SafetyChecker có tin tuyệt đối thay cho Bảng ngưỡng không?
- Giới hạn IP trong bộ nhớ có dùng kho chia sẻ hay chỉ per-instance, và ngưỡng đặt có đủ cho 4 lời gọi song song mỗi trang không?
- Client có tính phần phình base64 khi so với trần thân request 4 MB ở server không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | Sơ đồ 04: trần 4 MB không đủ cho ảnh 3 MB sau base64 | Đúng | Thiết kế bước 7 (02-api 3.1) chốt: giới hạn 3 triệu ký tự base64 (khoảng 2,2 MB ảnh). Đã sửa sơ đồ 02 và 04: chuỗi base64 ≤ 3 triệu ký tự (khoảng 2,2 MB ảnh) |
| 2 | Sơ đồ 03: cổng merge cho qua khi job có khoá không chạy | Đúng | Sơ đồ thiếu Bảng ngưỡng, Bộ kiểm an toàn, Bộ lọc đầu ra trong điều kiện chạy job có khoá, và cổng "mọi job đã chạy" yếu hơn ADR 0001 ("job có khoá phải đạt trước khi merge"). Đã sửa sơ đồ 03 theo ADR 0001: điều kiện chạy job có khoá liệt kê đủ đường dẫn; PR thuộc diện đó (kể cả từ fork) không merge được khi job có khoá chưa chạy và đạt |
| K1 | Ngưỡng in trên phiếu sửa được ở màn dò lại, Bộ kiểm an toàn tin tuyệt đối | Đúng, là rủi ro thật | Đọc nhầm ngưỡng in (6,5 thành 65) sẽ làm lỏng ngưỡng và bỏ sót. Travis chọn (10/12): mỗi phía lấy ngưỡng chặt hơn giữa ngưỡng in và Bảng ngưỡng; ghi ở thiết kế bước 7 AD-5 và E02-REQ-07 |
| K2 | Giới hạn IP theo instance, đủ cho 4 lời gọi song song không | Đã có | AD-10: theo instance (đã chấp nhận ở NFR-5); `read` 40 mỗi giờ, đủ cho 4 trang song song |
| K3 | Client có tính phần phình base64 không | Đã có | 02-api 3.1: giới hạn tính trên chuỗi base64 |
Cùng lần sửa: sơ đồ 05, 07, 08 cập nhật theo thiết kế bước 7 (01-architecture mục 12).
