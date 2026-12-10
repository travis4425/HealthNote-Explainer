# DeepSeek review — english-paths

Model: deepseek-chat. Diff so với: origin/main. 26 file, 2 lượt, có gửi kèm ngữ cảnh file. Token: vào 109303 (cache 1024), ra 1928. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (6)

1. **[CAO 80] docs/design/04-thresholds.md:60** — Ngưỡng kali/natri/bicarbonat dùng mEq/L nhưng bảng ghi mmol/L
   - Kịch bản: Mục kali in đơn vị 'mEq/L' (rất phổ biến trên phiếu Mỹ). AD-5 yêu cầu đơn vị Mục khớp đơn vị dòng; dòng ghi 'mmol/L (mEq/L)' nhưng cột 'Đơn vị dòng' là mmol/L, còn test mục 6 lại khẳng định 'mEq/L khớp dòng kali'. Nếu code chỉ so khớp đơn vị dòng (mmol/L) thì mọi Mục kali in mEq/L rơi vào 'không xác định' — bỏ sót nguy hiểm kali 6,8 mEq/L.
   - Sửa: Ghi rõ trong schema thresholds.json rằng mỗi dòng có danh sách đơn vị đồng nghĩa (mmol/L, mEq/L) và AD-5 so khớp theo danh sách đó, không chỉ một đơn vị.
2. **[TRUNG 80] docs/diagrams/07-sequence-voice.md:18** — Route TTS nhận chuỗi tự do từ client, gửi thẳng Cloud TTS
   - Kịch bản: UI POST 'Kết luận chữ như đang hiện' và 'giá trị so với phiếu' là chuỗi tự do lên route TTS; route chỉ chạy Bộ lọc mẫu liều rồi escape SSML và gửi Google Cloud TTS — kẻ gọi thẳng route có thể đọc văn bản tuỳ ý, biến route thành proxy TTS tốn phí và đọc nội dung chưa kiểm, trái AD-11.
   - Sửa: Chỉ nhận phần có mã (sourceId/direction/key) như 02-api §3.3, hoặc ghi rõ AD-11 thay thế hợp đồng này trước khi implement.
3. **[TRUNG 75] docs/design/04-thresholds.md:60** — Tiểu cầu/bạch cầu: đơn vị ×10⁹/L nhưng ngưỡng ghi 20/1000
   - Kịch bản: Dòng tiểu cầu ghi đơn vị ×10⁹/L với ngưỡng thấp 20, cao 1000. Giá trị 20 ×10⁹/L là tiểu cầu cực thấp (nguy hiểm đúng), nhưng giá trị 1000 ×10⁹/L là 1.000.000/µL — đúng. Tuy nhiên test mục 6 lại nói 'tiểu cầu "< 20" ra nguy hiểm' trong khi đơn vị ×10⁹/L thì '< 20' nghĩa là dưới 20 ×10⁹/L, khớp. Vấn đề: nếu phiếu in '150' với đơn vị 'G/L' (= 150 ×10⁹/L) thì bình thường, nhưng nếu in '150' với 'K/µL' (= 150 ×10⁹/L) cũng bình thường — không lỗi. Rủi ro thật: ngưỡng cao 1000 ×10⁹/L = 1.000.000/µL, nhưng tiểu cầu 1000 ×10⁹/L là cực hiếm; nếu Bộ đọc ảnh đọc '1.000' thành 1000 thì đúng, còn nếu đọc '1,000' (nghìn) thành 1,0 thì bỏ sót.
   - Sửa: Bổ sung test cho trường hợp tiểu cầu in '1.000' hoặc '1,000' với đơn vị ×10⁹/L để chắc AD-6 đọc đúng 1000 chứ không phải 1,0.
4. **[TRUNG 75] docs/diagrams/03-deployment.md:24** — Cổng merge cho qua khi job có khoá không chạy cho PR fork
   - Kịch bản: PR từ fork chạm Bộ kiểm an toàn/Bảng ngưỡng không chạy CI_KEY, nhưng GATE chỉ hỏi 'nếu PR thuộc diện cần job có khoá: job đó đã chạy và đạt?' — nếu điều kiện 'thuộc diện' được đánh giá theo nhánh (fork không chạy) thì thay đổi logic an toàn có thể vào prod mà không kiểm '0 bỏ sót nguy hiểm'.
   - Sửa: Đặt required check bắt buộc cho mọi PR chạm đường dẫn an toàn, kể cả fork (dùng workflow_run/pull_request_target có kiểm soát), và chặn merge khi thiếu.
5. **[TRUNG 72] docs/design/02-api.md:120** — explain nhận 480 Mục nhưng read tối đa 120/trang × 4 trang
   - Kịch bản: read giới hạn 120 Mục/trang, explain cho 480 Mục (4×120). Nhưng nếu người dùng có 4 trang, mỗi trang 120 Mục, tổng 480 — khớp. Tuy nhiên nếu Giao diện gộp thêm Mục từ trang lỗi đọc lại hoặc người dùng thêm Mục thủ công thì vượt 480 và bị 400. Không phải lỗi logic nhưng giới hạn cứng có thể chặn phiên hợp lệ.
   - Sửa: Ghi rõ trong 02-api rằng Giao diện phải chặn ở 480 Mục trước khi gọi, hoặc nâng giới hạn explain lên 500 để có đệm.
6. **[TRUNG 72] docs/diagrams/05-sequence-safety-check.md:30** — Ngưỡng in trên phiếu do người dùng sửa được vẫn được dùng
   - Kịch bản: Màn Dò lại cho sửa mọi trường của Mục gồm nguongNguyHiemTrenPhieu; SafetyChecker dùng ngưỡng in khi không tra được bảng (mẫu nước tiểu, tên ngoài bảng), nên người dùng (hoặc kẻ tấn công) sửa ngưỡng in thành giá trị rất cao sẽ làm lỏng ngưỡng và bỏ sót nguy hiểm.
   - Sửa: Không tin ngưỡng in từ client: chỉ dùng khi khớp Bảng ngưỡng, hoặc đánh dấu 'không xác định' khi ngưỡng in không đối chiếu được.

## Cần kiểm tra ngoài diff

- Trong data/thresholds.json, mỗi dòng có trường units[] liệt kê đủ đơn vị đồng nghĩa (mmol/L và mEq/L cho kali/natri/bicarbonat) không?
- lib/safety so khớp đơn vị Mục với dòng bảng theo danh sách units[] hay chỉ một chuỗi đơn vị?
- AD-6 khi gặp '1.000' với đơn vị ×10⁹/L có thực sự xét cả hai cách đọc (1,0 và 1000) và lấy mức nặng nhất không?
- Route /tts trong code thực tế có nhận trường chuỗi tự do (conclusion/compare) hay chỉ nhận mã như 02-api §3.3?
- SafetyChecker có lấy nguongNguyHiemTrenPhieu từ payload client và dùng trực tiếp khi không tra được Bảng ngưỡng không?
- GitHub Actions có đặt CI_KEY là required check cho mọi PR chạm lib/safety, data/thresholds, route không, kể cả PR từ fork?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | Kali, natri, bicarbonat in mEq/L không khớp dòng mmol/L | Sai (đã có) | `thresholds.json` có `units[]`; 01-architecture mục 6 ghi đơn vị đồng nghĩa khai báo theo từng dòng, mEq/L = mmol/L chỉ cho kali, natri, bicarbonat |
| 2 | Route TTS nhận chuỗi tự do | Sai (có chủ đích) | Travis chọn một giọng 10/12/2026; rủi ro C3 có giới hạn độ dài, 20.000 ký tự mỗi IP mỗi giờ, Bộ lọc đầu ra |
| 3 | Tiểu cầu, bạch cầu ×10⁹/L ghi 20/1000 | Sai | Đúng đơn vị: tiểu cầu 20 ×10⁹/L (= 20.000/µL) và 1000 ×10⁹/L |
| 4 | Cổng merge cho qua PR fork | Sai (đã sửa) | Sơ đồ 03 chặn merge khi PR thuộc diện cần job có khoá mà job chưa chạy |
| 5 | explain 480 Mục, read 120/trang | Sai | Cố ý: 4 trang × 120 (sửa theo soát bước 7) |
| 6 | Ngưỡng in sửa được vẫn được dùng | Sai (đã quyết) | Travis chọn ngưỡng chặt hơn giữa ngưỡng in và Bảng ngưỡng (AD-5 bước 1a) |
| K1–K6 | Code, schema, CI | Ngoài phạm vi | Chưa có code; làm ở bước 9 và lát 0 |

Ghi chú: diff được gửi không nhận diện đổi tên, nên DeepSeek soát lại toàn bộ nội dung cũ. PR này chỉ đổi tên file và sửa đường dẫn (26 file, 38 dòng), không đổi nội dung.
