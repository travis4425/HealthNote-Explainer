# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Next.js (TypeScript) trên Vercel, đã chốt ở ADR 0001. Màn ở bước 6 là HTML tĩnh trong `docs/ui/`; agy dựng lại bằng React ở bước 9 (profile ui).

## Users
Bệnh nhân từ 18 tuổi cầm phiếu kết quả khám in chữ (xét nghiệm, giấy ra viện, dặn dò sau khám hoặc tiểu phẫu, kết luận siêu âm hoặc X-quang bằng chữ) mà chưa hỏi được bác sĩ, gồm người lớn tuổi và người nước ngoài khám ở Việt Nam. Dùng trên điện thoại (Safari iOS, Chrome Android), thường lo lắng, đứng hoặc ngồi cầm tờ giấy. Người chấm Devpost xem qua demo và trang độ chính xác.

## Product Purpose
Giải thích phiếu kết quả bằng lời thường, có nguồn y khoa, trong 5 ngôn ngữ (vi, en, zh, es, ja), có giọng đọc, và nói thẳng khi cần gặp bác sĩ ngay. Thành công: người dùng hiểu từng dòng, biết hỏi bác sĩ câu gì, không hoảng không cần thiết, không bỏ sót giá trị nguy hiểm.

## Positioning
Ranh giới an toàn kiểm bằng code với ngưỡng có nguồn (không để LLM quyết), và độ chính xác của chính app được đo và công bố trong app. Đối thủ chỉ "chụp, giải thích, đọc to".

## Operating Context
Một lần dùng, không tài khoản, không lưu: Phiên chỉ ở bộ nhớ trình duyệt. Luồng: chọn ngôn ngữ và xác nhận 18 tuổi, chụp, dò lại bảng với ảnh gốc, kiểm an toàn, giải thích kèm nghe, in danh sách câu hỏi cho bác sĩ. Màn "nguy hiểm" thay thế giải thích và luôn hiện 115 kèm "hoặc số cấp cứu nơi bạn đang ở".

## Capabilities and Constraints
- Không chẩn đoán, không khuyên thuốc hay liều; có lời miễn trừ ở mọi màn kết quả.
- Dùng khoảng tham chiếu và đơn vị in trên phiếu, không quy đổi đơn vị.
- Chữ giao diện lấy từ bảng ngôn ngữ của 5 ngôn ngữ (không chữ cứng); tên Mục giữ đúng chữ in trên phiếu.
- Từ chiều rộng 360 px, vùng chạm tối thiểu 44 px, chữ nội dung tối thiểu 16 px, tương phản WCAG AA.
- Không phát âm thanh khi người dùng chưa bấm nghe. Xuất danh sách câu hỏi bằng bản in của trình duyệt (CSS in), không thêm thư viện.
- Không dùng phiếu thật của ai; mọi ảnh và số liệu minh hoạ là phiếu mẫu tự tạo có nhãn "PHIẾU MẪU — DỮ LIỆU GIẢ".

## Brand Commitments
Tên: HealthNote Explainer. Chưa có logo hay màu; Travis đồng ý để Claude đề xuất (10/12/2026). Giọng đọc: nữ, ấm, nhẹ nhàng.

## Evidence on Hand
`03-prd.md`, `03-prd-epics.md`, `GLOSSARY.md`, `docs/adr/0001-0006`. Chưa có ảnh phiếu, số đo độ chính xác hay lời chứng nào; không bịa. Trang độ chính xác ở bước 6 dùng số minh hoạ có nhãn "mẫu".

## Product Principles
1. Bảng chỉ số cạnh ảnh gốc là nguồn sự thật; người dùng dò lại trước khi giải thích.
2. Nguy hiểm thì dừng và chỉ đường tới bác sĩ, không giải thích thêm.
3. Mỗi câu giải thích truy được về nguồn; không nguồn thì nói không có nguồn.
4. Nói thật về giới hạn: đo công khai, nêu rõ bộ mẫu là mô phỏng.
5. Bình tĩnh và rõ, không dọa, không trấn an tuyệt đối.

## Accessibility & Inclusion
Người lớn tuổi, đọc bằng ngôn ngữ thứ hai, đọc to bằng giọng; ngôn ngữ zh và ja cần phông và độ dài dòng phù hợp. Không dùng màu làm tín hiệu duy nhất (đỏ phải kèm chữ và biểu tượng).
