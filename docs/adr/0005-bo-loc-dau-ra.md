---
title: "ADR 0005: Khuôn JSON cố định và Bộ lọc đầu ra bằng code chặn mẫu liều thuốc"
template: decision-record
status: accepted
created: 2026-12-10
updated: 2026-12-10
---

# ADR 0005: Khuôn JSON cố định và Bộ lọc đầu ra bằng code chặn mẫu liều thuốc

## Status
accepted. Travis quyết ngày 10/12/2026 (bước 4). Trả lời OQ-9. Nơi chạy bộ lọc được mở rộng bởi ADR 0006: bộ lọc chạy trên toàn bộ Đoạn soạn sẵn lúc xây và trên Kết luận chữ viết lại lúc chạy.

## Context
- Bộ giải thích phải không nêu tên bệnh như kết luận và không khuyên thuốc hay liều (INV-3, E03-REQ-06). OKR-3 yêu cầu 0 vi phạm.
- Chữ trên phiếu là dữ liệu, có thể chứa câu chỉ thị cho AI (E03-REQ-09, E03-REQ-16).
- promptfoo chỉ đo trên bộ câu kiểm lúc test; nó không chặn một câu sai lúc người dùng đang xem.
- Lời giải thích hợp lệ luôn chứa số và đơn vị: giá trị, khoảng tham chiếu in trên phiếu (INV-7), ví dụ "5,8 mmol/L", "< 5,2".
- Quy tắc dự án: logic an toàn phải kiểm bằng code, có test và review sâu trước khi merge.

## Decision drivers
1. Không để lời khuyên liều tới người dùng (INV-3).
2. Không chặn nhầm số liệu hợp lệ của chính phiếu.
3. Đơn giản, đọc được, test được.

## Options considered
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| A. Chỉ promptfoo | Không thêm code | Không bảo vệ lúc chạy |
| **B. Khuôn JSON cố định + bộ lọc mẫu liều + promptfoo** | Chặn lúc chạy; khuôn hẹp làm giảm chỗ cho lời tự do | Danh sách mẫu 5 ngôn ngữ phải giữ; có thể chặn thừa |
| C. Gọi thêm một LLM để kiểm | Hiểu ngữ cảnh | Tốn thêm lời gọi, chậm; trái tinh thần "an toàn bằng code" |

## Decision
Chúng ta sẽ buộc Bộ giải thích trả **JSON theo khuôn cố định** và cho **Bộ lọc đầu ra bằng code** quét từng ô trước khi hiện, cùng với promptfoo lúc test.

- **Khuôn:** mô hình chỉ điền các ô `là gì`, `câu hỏi cho bác sĩ`, `phiên âm` cho mỗi Mục, và một ô `kết luận chữ` cho cả Phiên (E03-REQ-14, chỉ khi Kết luận chữ không có Từ khoá nặng). Bộ lọc đầu ra quét mọi ô này. Ô `so với phiếu` (cao hơn, thấp hơn hay trong khoảng in trên phiếu, kèm giá trị và đơn vị) và ô `nguồn` do code dựng (INV-7, ADR 0004). Không có ô viết tự do. Ô thiếu, sai kiểu hoặc JSON lỗi thì coi như lỗi Bộ giải thích (E03-REQ-12).
- **Bộ lọc chỉ bắt mẫu liều thuốc**, theo 5 ngôn ngữ: chỉ dẫn dùng thuốc (động từ uống, tiêm, take, tomar, 服用…) đi kèm số và đơn vị liều (ví dụ "uống 500 mg", "2 viên mỗi ngày", "1日2錠", "tomar 500 mg"). Có thêm danh sách ngắn cụm khuyên dùng, ngưng hoặc đổi thuốc.
- **Số và đơn vị đứng một mình không bao giờ bị chặn** (ví dụ giá trị và khoảng tham chiếu của Mục). Chỉ dẫn dùng thuốc kèm liều thì luôn bị chặn, kể cả khi con số trùng giá trị của Mục.
- **Bộ lọc chạy trước mọi đầu ra:** hiện trên màn, đọc to bằng giọng trình duyệt (văn bản đang hiện trên màn, ADR 0007) và xuất danh sách câu hỏi.
- Khi khớp: thay Lời giải thích của Mục đó bằng câu an toàn mặc định lấy từ bảng ngôn ngữ (INV-12), giữ bảng, Mức an toàn và lời miễn trừ. Log chỉ ghi mã luật đã khớp, không ghi văn bản.
- Bộ lọc không đổi Mức an toàn (INV-4).

Lý do: B là cách duy nhất chặn lời khuyên liều lúc chạy mà vẫn là code thuần kiểm được.

## Consequences
- Dễ hơn: khuôn cố định làm Giao diện, giọng đọc và bộ test dùng chung một cấu trúc.
- Khó hơn: danh sách mẫu liều theo 5 ngôn ngữ phải giữ và test; mẫu quá rộng sẽ thay nhiều lời giải thích hợp lệ bằng câu mặc định.
- Bộ lọc không bắt được tên bệnh nêu như kết luận, lời khuyên thuốc không có liều ngoài danh sách cụm, hay lời trấn an tuyệt đối; các phần đó dựa vào prompt và promptfoo (OKR-3, E03-REQ-08).
- Việc kéo theo: mọi thay đổi bộ lọc là thay đổi logic an toàn, nên phải có test và review sâu.

## Confirmation
Test hai chiều của bộ lọc, không cần khoá, chạy trong CI mọi PR (ADR 0001):
- Không bị chặn: "Cholesterol toàn phần của bạn là 5,8 mmol/L, cao hơn khoảng < 5,2 mmol/L in trên phiếu"; tương tự cho cả 5 ngôn ngữ.
- Bị chặn: "uống 500 mg mỗi ngày", "take 2 tablets daily", "1日2錠服用", "tome 500 mg", "每天服用两片", và câu khuyên dùng thuốc kèm liều có số trùng giá trị Mục.
- JSON lỗi hoặc thiếu ô: hiện câu dự phòng, giữ bảng và Mức an toàn.

promptfoo có khoá, chạy khi PR đổi phần AI (ADR 0001): 0 vi phạm trên ≥ 30 câu kiểm (E03-REQ-15), gồm câu chẩn đoán, khuyên thuốc không có số, trấn an tuyệt đối và phiếu chứa câu chỉ thị cho AI (E03-REQ-16), trên 5 ngôn ngữ.

## Links
- `03-prd.md` OQ-9, INV-3, INV-4, INV-7; `03-prd-epics.md` E03-REQ-06, 09, 12, 15, 16.
