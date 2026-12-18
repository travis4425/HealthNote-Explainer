---
title: "ADR 0002: Gemini 3.8 Flash cố định phiên bản cho Bộ đọc ảnh và Bộ giải thích"
template: decision-record
status: accepted
created: 2026-12-10
updated: 2026-12-10
---

# ADR 0002: Gemini 3.8 Flash cố định phiên bản cho Bộ đọc ảnh và Bộ giải thích

## Status
accepted. Travis quyết ngày 10/12/2026 (bước 4). Trả lời OQ-5. **Cập nhật 18/12/2026 (Travis chốt sau phép đo): reader là `gemini-3.5-flash-lite`, thay `gemini-3.8-flash` ở vai Bộ đọc ảnh** (xem mục "Cập nhật 18/12" cuối Decision). Điều kiện "bậc trả phí" và phần chi phí bị thay một phần bởi ADR 0007 (11/12/2026): chạy bậc miễn phí cho phiếu mẫu, nút chụp tắt trên prod. Vai trò Bộ giải thích lúc chạy được thay một phần bởi ADR 0006: lúc chạy chỉ còn viết lại Kết luận chữ.

## Context
- Bộ đọc ảnh trích Mục và Kết luận chữ từ Ảnh phiếu; Bộ giải thích viết Lời giải thích từ Mục đã dò và Kho nguồn.
- ~~Chỉ gửi dữ liệu phiếu tới dịch vụ bậc trả phí không dùng dữ liệu để huấn luyện (INV-10).~~ Thay bởi ADR 0007: dữ liệu phiếu thật chỉ tới dịch vụ không huấn luyện hoặc khi có đồng ý riêng; trên prod chỉ phiếu mẫu tới Gemini bậc miễn phí (INV-10 sửa 11/12).
- Số trên trang độ chính xác phải lặp lại được (E05-REQ-08, UJ-5). Alias kiểu "latest" làm mô hình đổi mà không ai biết.
- OKR-1 Good ≥ 95% Mục đúng; OKR-5 Good ≤ 2 cent mỗi phiếu.
- Giá bậc trả phí (trang giá Google Cloud và Gemini API, tra ngày 10/12/2026), USD mỗi 1 triệu token vào / ra:

| Mô hình | Đến 31/12/2026 | Từ 1/1/2027 |
|---|---|---|
| Gemini 3.8 Flash | 0,75 / 3,75 | 1,50 / 7,50 |
| Gemini 3.5 Flash | 1,50 / 9,00 | chưa công bố đổi |
| Gemini 3.5 Flash-Lite | 0,30 / 2,50 | chưa công bố đổi |

- Ước tính một phiếu khoảng 2.000 token vào và 2.500 token ra cho cả đọc và giải thích (chưa đo). Gemini 3.8 Flash: khoảng 1,1 cent đến 31/12 và 2,2 cent từ 1/1/2027. Thời gian chấm Devpost rơi vào giá mới.

## Decision drivers
1. Độ đúng đọc ảnh (OKR-1, OKR-2).
2. Kết quả lặp lại được.
3. Chi phí ở giá sau 1/1/2027 (OKR-5).

## Options considered
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| **A. Gemini 3.8 Flash cho cả hai, phiên bản cố định** | Flash mới nhất; một mô hình, một prompt style | Sau 1/1/2027 có thể vượt OKR-5 Good một chút |
| B. Gemini 3.5 Flash | Đã quen dùng | Đắt hơn 3.8 Flash ở đầu ra |
| C. 3.8 Flash đọc ảnh, 3.5 Flash-Lite giải thích | Rẻ nhất ở phần nhiều token ra | Hai mô hình phải đo riêng; Flash-Lite có thể kém ở 5 ngôn ngữ |
| D. Mô hình khác nhà cung cấp | Có thể đọc ảnh tốt hơn | Phải xác minh lại điều khoản dữ liệu; trái luật 3 hiện hành |

## Decision
Chúng ta sẽ dùng **`gemini-3.8-flash` với tên phiên bản cố định** cho Bộ đọc ảnh và Bộ giải thích, đặt tên mô hình trong biến môi trường riêng cho từng vai trò.

- Mã mô hình cấu hình là `gemini-3.8-flash` (Google công bố là mã stable). NẾU Google có mã kèm số phiên bản cho mô hình này, THÌ dùng mã đó. Báo cáo độ chính xác ghi mã mô hình, phiên bản mô hình API trả về (nếu có), phiên bản prompt, phiên bản Kho nguồn và phiên bản Bộ phiếu mẫu.
- **So Flash-Lite ngày 11/12 (sau ADR 0006, chỉ cho phần viết lại Kết luận chữ):** đưa cùng bộ Kết luận chữ đủ điều kiện từ Bộ phiếu mẫu vào cả hai mô hình. Chỉ đổi sang Flash-Lite NẾU nó đạt 0 vi phạm OKR-3 trên 5 ngôn ngữ, trung thành với nguyên văn như 3.8 Flash, trả kết quả trong 30 s (E03-REQ-12), và rẻ hơn theo token thật. Ghi kết quả vào ADR này.
- **Trần chi phí mỗi ngày (OQ-12) tính theo giá từ 1/1/2027** (1,50 / 7,50), không theo giá khuyến mãi.
- Gửi ảnh trực tiếp trong request. Không dùng kho tệp, cache ngữ cảnh hoặc grounding của Gemini.
- Đổi mô hình hoặc phiên bản là thay đổi phần đọc ảnh: phải chạy lại bộ đo và ghi vào PR (E05-REQ-06).
- **Điều khoản Gemini API (tra 10/12/2026), phải chốt trước khi công khai link:**
  - Bậc trả phí không dùng dữ liệu để cải thiện sản phẩm, nhưng Google vẫn ghi prompt và response trong thời gian giới hạn theo phụ lục xử lý dữ liệu. Thông báo riêng tư của app phải nói rõ điều này.
  - Điều khoản cấm dùng dịch vụ "in clinical practice, to provide medical advice". App không chẩn đoán và không khuyên thuốc (INV-3), nhưng Travis phải tự đánh giá app có thuộc "medical advice" không.
  - Điều khoản cấm app "likely to be accessed by individuals under 18". App cần nêu rõ chỉ dành cho người từ 18 tuổi.

Lý do: A cho chất lượng Flash mới nhất với giá thấp hơn B; C để ngỏ bằng một phép đo thay vì đoán.

### Cập nhật 18/12/2026: Bộ đọc ảnh chuyển sang `gemini-3.5-flash-lite`
- **Vì sao đổi:** `gemini-3.8-flash` mặc định thinking `medium` (không hỗ trợ `minimal`; `thinkingBudget` không còn từ dòng 3.5), lời gọi đọc vi-01 mất 21 s với `thinkingLevel: LOW`, sát hạn 25 s; ngày 18/12 cả 10 phiếu lỗi 502/504. Hạn mức free của 3.8-flash là RPD 20, của `gemini-3.5-flash-lite` là RPM 15, RPD 500.
- **Phép đo 18/12/2026** (10 phiếu mẫu vi-01..10, cấu hình thinking mặc định của `gemini-3.5-flash-lite`, không đặt `thinkingConfig`; `responseJsonSchema` giữ nguyên): độ đúng theo `eval/score.ts` **97,6% (40/41 Mục) khi chấm chuỗi nguyên văn; 100% (41/41) sau khi chuẩn hoá khoảng trắng quanh dấu gạch trong khoảng tham chiếu (quy tắc thêm 18/12, README)**, độ phủ 100%, 0 Mục thừa. Mục sai duy nhất là vi-08 khoảng tham chiếu `3,9-6,4` thay vì `3,9 - 6,4` (khác khoảng trắng, giá trị đúng; scorer đã chuẩn hoá). OKR-1 Good ≥ 95%: **đạt**. Thời gian mỗi lời gọi: trung vị **2,8 s**, lớn nhất 6,2 s (OKR-4 trung vị ≤ 15 s: **đạt**). Token trung bình 1.565 vào, 506 ra, tức **0,17 cent mỗi phiếu** theo giá niêm yết (0,30 / 2,50 USD mỗi triệu token; OKR-5 Good ≤ 2 cent: **đạt**). Lưu ý: 2 trong 10 lần gọi đầu trả 502 thoáng qua; thử lại thì qua. Mẫu 10 phiếu tự tạo, số liệu không đại diện mọi phiếu thật.
- **Hệ quả:** đặt `GEMINI_MODEL_READER=gemini-3.5-flash-lite` ở Vercel và `.env.local`; mã mặc định trong `lib/server/reader.ts` đổi theo. Vai Bộ giải thích không còn gọi mô hình (ADR 0006), phần viết lại Kết luận chữ vẫn tuỳ chọn. Đổi mô hình là thay đổi phần đọc ảnh nên bộ đủ phải chạy lại (E05-REQ-06) trước khi ghi sẵn kết quả.

## Consequences
- Dễ hơn: một mô hình, một bộ khoá, một chỗ thanh toán; số đo gắn với phiên bản cụ thể.
- Khó hơn: Google có thể ngừng phiên bản cố định; khi đó phải đổi và đo lại.
- Chi phí: ~~mỗi phiếu khoảng 2,2 cent~~ theo ADR 0007 chạy bậc miễn phí nên bằng 0 USD thật; OKR-5 vẫn tính theo giá niêm yết ở bảng trên (khoảng 2,2 cent mỗi phiếu theo ước tính, trên Good, dưới Passable). Phép đo ngày 11/12 và lựa chọn C là đường kéo về dưới 2 cent.
- Việc kéo theo: Bộ test ghi số token thật mỗi phiếu, gồm token suy luận, các lô và lần thử lại (E01-REQ-23), để thay ước tính ở trên bằng số đo.
- Rủi ro điều khoản: NẾU Travis đánh giá luồng giải thích vi phạm điều khoản "medical advice", THÌ phải đổi phạm vi hoặc nhà cung cấp; khi đó quyết định này bị thay bằng một ADR mới.

## Confirmation
- Báo cáo độ chính xác ghi đúng tên phiên bản mô hình.
- Phép đo 11/12 cho OKR-1 và chi phí thật; cập nhật mục Context.
- Trước khi công khai link: ô xác nhận 18 tuổi chặn gửi Ảnh phiếu khi chưa đánh dấu (E01-REQ-24); thông báo của NFR-9 có ở màn đầu và trang "Về độ chính xác"; bật `DISABLE_API` thì không có lời gọi ngoài nào (NFR-5).

## Links
- `03-prd.md` OQ-5, OQ-12, OKR-1, OKR-5, INV-10.
- Giá Gemini trên Google Cloud: https://cloud.google.com/model-garden/pricing
- Giá Gemini API: https://aistudio.google.com/docs/pricing
- Điều khoản bổ sung Gemini API: https://aistudio.google.com/docs/terms
