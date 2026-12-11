# DeepSeek review — e01-s1

Model: deepseek-reasoner. Diff so với: main. 33 file, 2 lượt, có gửi kèm ngữ cảnh file. Token: vào 79991 (cache 1024), ra 49737. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[TRUNG 80] lib/server/reader.ts:19** — Prompt chạy thật lệch với eval/prompts/read.md dù ghi 'khớp'
   - Kịch bản: Comment nói READER_SYSTEM_PROMPT 'Khớp eval/prompts/read.md (version 1.0)' nhưng bản nhúng bỏ hết quy tắc về criticalRange, unit/refRange null, specimen, confidence, conclusion ≤4000 ký tự và giới hạn 120 dòng; eval chạy trên read.md nên không đo đúng hành vi production, và model có thể bỏ trống criticalRange khiến bảng ngưỡng nguy hiểm không có dữ liệu để kiểm.
   - Sửa: Chỉ dùng một nguồn prompt duy nhất (sinh hằng số từ eval/prompts/read.md lúc build hoặc import nguyên văn) để runtime và eval không lệch nhau.
2. **[TRUNG 74] app/api/v1/read/route.ts:74** — Mọi 429 đều khoá hết 16 lượt live cả ngày
   - Kịch bản: reader trả QUOTA_EXHAUSTED kèm retryAfterSeconds cho lỗi 429; route gọi exhaustLiveCalls() bất kể retryAfter, nên một lần vượt hạn mức theo phút (retry 30–60 giây) cũng đặt liveCallCount = 16 và tắt đọc live tới nửa đêm giờ Pacific, dù Google đã hết hạn mức ngày hay chưa.
   - Sửa: Chỉ exhaustLiveCalls() khi không có retryAfterSeconds hoặc retryAfter lớn; ngược lại trả lỗi kèm retryAfter để người dùng thử lại sau.
3. **[TRUNG 72] lib/server/samples.ts:70** — Kết quả ghi sẵn gán cứng specimen 'blood', criticalRange null
   - Kịch bản: deriveFromAnswer sinh mọi item của mọi phiếu mẫu với specimen: 'blood', criticalRange: null, confidence: 1, nên phiếu mẫu nước tiểu bị coi là máu và mất khoảng nguy hiểm; bảng ngưỡng kiểm bằng code chọn ngưỡng theo specimen sẽ so sai cho các phiếu mẫu.
   - Sửa: Đọc specimen/criticalRange/confidence từ file fixture (answer.json/read.json) thay vì gán cứng.

## Cần kiểm tra ngoài diff

- ItemSchema trong lib/types.ts (phần có sẵn) có .strict() hoặc trường bắt buộc nào khiến ReadResponseSchema (omit id/pageId/edited) từ chối item có 'box' hoặc thiếu trường, làm mọi lần đọc trả UPSTREAM_BAD_OUTPUT không?
- withGuard hoặc log() có ghi lại request body (chứa base64 ảnh phiếu) khi lỗi/rate-limit không?
- CSP trong getSecurityHeaders (next.config.ts) có cho phép img-src blob: để ảnh xem trước bằng URL.createObjectURL hiển thị không?
- lib/server/guard.ts chặn kích thước body dựa trên độ dài thật (đọc stream/arrayBuffer) hay chỉ đọc header Content-Length? Route test chỉ chứng minh chặn dựa trên header, nên client bỏ header (chunked) có thể lọt body vượt MAX_BODY_BYTES.
- POST /api/v1/read có tự loại bỏ EXIF/GPS khỏi ảnh trước khi gửi Gemini không, hay chỉ dựa vào resize phía client? Route test gửi base64 còn nguyên marker mà vẫn được chuyển nguyên cho model.
- @google/genai khai báo engines node>=22 trong khi phần còn lại của lockfile hỗ trợ Node 20.19 — CI/production đang chạy Node phiên bản nào?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/server/reader.ts:19 Prompt chạy thật lệch với eval/prompts/read.md dù ghi 'khớp' | Đúng | Prompt nhúng rút gọn. Sửa: `eval/prompts/read.ts` là nguồn duy nhất, `reader.ts` import. |
| 2 | app/api/v1/read/route.ts:74 Mọi 429 đều khoá hết 16 lượt live cả ngày | Đúng một phần, giữ | Tiêu chí #16 yêu cầu 429 làm nút tắt và về kết quả ghi sẵn; counter theo instance nên chỉ ảnh hưởng instance đó. Ghi nhận rủi ro RPM 5. |
| 3 | lib/server/samples.ts:70 Kết quả ghi sẵn gán cứng specimen 'blood', criticalRange null | Đúng, hoãn | Shortcut đã ghi trong code; thay bằng `<id>.read.json` thật khi chạy 10 phiếu qua Gemini (bước chạy tay, khoá local, ≤ 20 lời gọi). |
| K1 | ItemSchema trong lib/types.ts (phần có sẵn) có .strict() hoặc trường bắt buộc nào khiến ReadResponseSchema (omit id/pageId/edited) từ chối item có 'box' hoặc thiếu trường, làm mọi lần đọc trả UPSTREAM_BAD_OUTPUT không? | Sai | Test route chạy phiếu mẫu qua schema, pass; `box` tuỳ chọn. |
| K2 | withGuard hoặc log() có ghi lại request body (chứa base64 ảnh phiếu) khi lỗi/rate-limit không? | Sai | `log()` chỉ nhận trường cho phép (AD-8); test FAKE_MARK ở guard và route. |
| K3 | CSP trong getSecurityHeaders (next.config.ts) có cho phép img-src blob: để ảnh xem trước bằng URL.createObjectURL hiển thị không? | Sai | `img-src 'self' blob: data:` có sẵn trong buildCsp. |
| K4 | lib/server/guard.ts chặn kích thước body dựa trên độ dài thật (đọc stream/arrayBuffer) hay chỉ đọc header Content-Length? Route test chỉ chứng minh chặn dựa trên header, nên client bỏ header (chunked) có thể lọt body vượt MAX_BODY_BYTES. | Sai | Guard đọc luồng và dừng khi vượt 4 MB (test guard L0-3b). |
| K5 | POST /api/v1/read có tự loại bỏ EXIF/GPS khỏi ảnh trước khi gửi Gemini không, hay chỉ dựa vào resize phía client? Route test gửi base64 còn nguyên marker mà vẫn được chuyển nguyên cho model. | Đúng, theo thiết kế | 02-api 3.1: máy chủ chuyển ảnh nguyên trạng; EXIF bị bỏ ở canvas Giao diện (test image.test.ts). |
| K6 | @google/genai khai báo engines node>=22 trong khi phần còn lại của lockfile hỗ trợ Node 20.19 — CI/production đang chạy Node phiên bản nào? | Sai | CI chạy Node 24. |
