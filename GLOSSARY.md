# HealthNote Explainer

Giải thích phiếu kết quả khám in chữ bằng lời thường, có nguồn, có ranh giới an toàn kiểm bằng code. Tên tiếng Việt dưới đây là tên chuẩn trong tài liệu và mã nguồn (tên tiếng Anh trong code ghi trong ngoặc).

## Phiếu và dữ liệu đọc được

**Phiên** (`Session`):
Một lần dùng app, từ lúc chụp **Ảnh phiếu** tới lúc đóng trang; chỉ tồn tại trong trình duyệt.
_Avoid_: lượt, hồ sơ, tài khoản

**Ảnh phiếu** (`ReportImage`):
Ảnh một trang phiếu kết quả in chữ do người dùng chụp hoặc chọn. Một **Phiên** có từ 1 đến 4 Ảnh phiếu.
_Avoid_: scan, tài liệu, phim chụp

**Mục** (`Item`):
Một dòng chỉ số đọc từ **Ảnh phiếu**: tên, giá trị, đơn vị, khoảng tham chiếu, cờ và ngưỡng nguy hiểm in trên phiếu (nếu có), mẫu bệnh phẩm (máu, nước tiểu, khác, không rõ), độ tin cậy.
_Avoid_: chỉ số (khi nói về dòng đã đọc), field, row

**Kết luận chữ** (`Conclusion`):
Phần kết luận và ghi chú viết bằng chữ trên phiếu, không thuộc **Mục** nào.
_Avoid_: ghi chú bác sĩ, chẩn đoán

**Dò lại** (`Review`):
Bước người dùng so **Mục** với **Ảnh phiếu**, sửa nếu sai và xác nhận; chưa dò lại thì chưa được giải thích.
_Avoid_: xác minh, duyệt

## An toàn

**Mức an toàn** (`SafetyLevel`):
Một trong "bình thường", "lệch", "nguy hiểm", "không xác định", do **Bộ kiểm an toàn** đặt cho mỗi **Mục** và cho cả **Phiên**.
_Avoid_: mức độ nghiêm trọng, risk score

**Bảng ngưỡng** (`ThresholdTable`):
Bảng cố định trong repo: chỉ số, đơn vị, ngưỡng nguy hiểm thấp và cao, nguồn của từng dòng.
_Avoid_: reference range (đó là khoảng in trên phiếu)

**Từ khoá nặng** (`SevereKeyword`):
Từ hoặc cụm từ trong **Kết luận chữ** đủ để đặt **Phiên** vào mức "nguy hiểm"; có danh sách đã duyệt cho 5 ngôn ngữ.
_Avoid_: red flag

**Cụm phủ định** (`NegationCue`):
Cụm đứng trước hoặc sau **Từ khoá nặng** trong cùng mệnh đề cho biết điều đó không có, ví dụ "không thấy", "no evidence of", "なし" (tiếng Nhật đặt sau).
_Avoid_: negation word

**Cụm chưa loại trừ** (`UnresolvedCue`):
Cụm cho biết điều nặng chưa được loại trừ hoặc còn nghi ngờ, ví dụ "không loại trừ", "nghi ngờ", "cannot exclude"; thắng **Cụm phủ định**, trừ khi chính cụm nghi ngờ bị phủ định ("không thấy hình ảnh nghi ngờ").
_Avoid_: phủ định kép, hedge

**Bộ kiểm an toàn** (`SafetyChecker`):
Phần code thuần, không dùng LLM, là nơi duy nhất đặt **Mức an toàn**.

**Bộ lọc đầu ra** (`OutputFilter`):
Phần code thuần quét **Lời giải thích** để chặn mẫu liều thuốc trước khi hiện cho người dùng.
_Avoid_: moderation, kiểm duyệt

## Giải thích

**Kho nguồn** (`SourceLibrary`):
Các đoạn nội dung y khoa có nguồn, chép sẵn vào repo, là căn cứ duy nhất của **Lời giải thích**.
_Avoid_: knowledge base, RAG, tài liệu tham khảo

**Đoạn soạn sẵn** (`PrewrittenText`):
Nội dung "là gì", "câu hỏi cho bác sĩ", "phiên âm" cho một chỉ số trong **Kho nguồn**, theo một hướng (cao, thấp, trong khoảng) và một ngôn ngữ; sinh trước và kiểm trước khi phát hành.
_Avoid_: template, câu mẫu

**Lời giải thích** (`Explanation`):
Phần hiện cho một **Mục**, ghép từ **Đoạn soạn sẵn** cùng phần so với khoảng in trên phiếu và nguồn.
_Avoid_: kết luận, tư vấn, chẩn đoán

## Đo lường

**Bộ phiếu mẫu** (`Fixtures`):
20–30 phiếu tự tạo kèm đáp án, không có phiếu thật của ai.
_Avoid_: dataset, dữ liệu thật

**Báo cáo độ chính xác** (`AccuracyReport`):
Kết quả lần chạy bộ test gần nhất trên **Bộ phiếu mẫu**, sinh tự động và hiện trên trang "Về độ chính xác".
_Avoid_: benchmark, điểm
