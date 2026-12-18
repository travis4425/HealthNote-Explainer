# DeepSeek review — e03-s1-giao-dien

Model: deepseek-reasoner. Diff so với: main. 9 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 25687 (cache 640), ra 15272. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[CAO 76] app/_components/ExplainScreen.tsx:97** — whatIs/phonetic không qua filterOutput trước khi hiển thị và TTS
   - Kịch bản: LLM trả whatIs kiểu 'Bạn bị đái tháo đường, uống 500 mg metformin mỗi ngày' — bộ lọc chỉ áp cho questions và conclusion.rest.text, nên nội dung bị chặn vẫn hiện ở dòng 97 và được SpeakButton (dòng 122) đọc to cho người dùng.
   - Sửa: Áp filterOutput cho e.whatIs (và phonetic) trước khi render và truyền vào SpeakButton; không qua thì hiện x.filtered và không đọc.
2. **[TRUNG 72] app/_components/ReadFlow.tsx:126** — explain lỗi buộc sang bước explain, không có đường quay lại sửa bảng
   - Kịch bản: Khi submitExplain gặp TIMEOUT/UPSTREAM_BAD_OUTPUT, người dùng bị đẩy sang màn fail của ExplainScreen chỉ có nút Thử lại (không onBack/sửa bảng, tab không bấm được), trong khi trước đây vẫn ở ReviewScreen để sửa giá trị OCR rồi thử lại.
   - Sửa: Không setStep('explain') khi lỗi (giữ notice + retry ở ReviewScreen như cũ) hoặc truyền nút quay lại/sửa bảng vào màn fail.
3. **[TRUNG 70] app/_components/ExplainScreen.tsx:82** — Stamp 'Chưa có nguồn' hiển thị cho reason filtered/no_direction
   - Kịch bản: Mục có reason 'filtered' (nội dung bị chặn) hoặc 'no_direction' (chưa so được khoảng in) vẫn bị gắn nhãn 'Chưa có nguồn', mâu thuẫn với câu giải thích ngay dưới và gây hiểu sai lý do thiếu giải thích.
   - Sửa: Thêm nhãn stamp riêng cho filtered/no_direction (hoặc dùng stampUnk) thay vì mặc định stampNoSrc.

## Cần kiểm tra ngoài diff

- Server /api/v1/explain có chạy filterOutput cho whatIs và phonetic trước khi trả về không?
- Server tính direction (high/low/in_range) bằng code từ value/refRange hay để LLM tự sinh, và có kiểm khớp với khoảng in không?
- Có test hiện có nào kiểm ReadFlow chuyển bước khi explain lỗi/thành công/critical và đường quay lại từ màn fail không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | app/_components/ExplainScreen.tsx:97 whatIs/phonetic không qua filterOutput trước khi hiển thị và TTS | Đúng một phần | Máy chủ đã lọc whatIs, câu hỏi, phiên âm trước khi trả. Vẫn thêm lớp lọc thứ hai ở máy khách (hiện và đọc to): chữ không qua bộ lọc thì hiện câu `filtered`; có test |
| 2 | app/_components/ReadFlow.tsx:126 explain lỗi buộc sang bước explain, không có đường quay lại sửa bảng | Đúng, chấp nhận | Lỗi explain vẫn hiện bảng đã dò, mức an toàn, 'hãy hỏi bác sĩ' và nút thử lại (issue #27); không có nút quay lại sửa bảng ở lát này, ghi vào giới hạn |
| 3 | app/_components/ExplainScreen.tsx:82 Stamp 'Chưa có nguồn' hiển thị cho reason filtered/no_direction | Chấp nhận | Nhãn 'chưa có nguồn' dùng chung cho các nhánh không giải thích được; câu bên dưới đúng từng nhánh |
| K1 | Server /api/v1/explain có chạy filterOutput cho whatIs và phonetic trước khi trả về không? | Đúng | Route lọc whatIs, câu hỏi và phiên âm (PR #74) |
| K2 | Server tính direction (high/low/in_range) bằng code từ value/refRange hay để LLM tự sinh, và có kiểm khớp với khoảng in không? | Đúng | `computeDirection` tính từ khoảng in hoặc cờ bằng code; không có LLM (PR #69) |
| K3 | Có test hiện có nào kiểm ReadFlow chuyển bước khi explain lỗi/thành công/critical và đường quay lại từ màn fail không? | Một phần | Test ExplainScreen và parse; chưa có test luồng ReadFlow đầu-cuối, kiểm tay trước khi nộp |
