---
title: "ADR 0004: Kho nguồn là đoạn MedlinePlus phạm vi công cộng chép vào repo"
template: decision-record
status: accepted
created: 2026-12-10
updated: 2026-12-10
---

# ADR 0004: Kho nguồn là đoạn MedlinePlus phạm vi công cộng chép vào repo

## Status
accepted. Travis quyết ngày 10/12/2026 (bước 4). Trả lời OQ-8.

## Context
- Bộ giải thích phải chỉ dùng Kho nguồn và gắn liên kết nguồn cho mỗi Lời giải thích (INV-8, E03-REQ-04).
- NẾU Mục không có đoạn trong Kho nguồn, THÌ không hiện lời giải thích tự do (E03-REQ-05).
- Máy chủ không giữ trạng thái; số đo phải lặp lại được (E05-REQ-08).
- MedlinePlus có hai loại nội dung: nội dung do chính phủ Mỹ (NLM) soạn thuộc phạm vi công cộng, dùng lại được nếu ghi nguồn; nội dung mua bản quyền (bách khoa A.D.A.M., chuyên khảo thuốc) thì không được chép (trang "Using content" của MedlinePlus, tra 10/12/2026).
- Nội dung MedlinePlus chủ yếu bằng tiếng Anh, một phần tiếng Tây Ban Nha. Lời giải thích phải viết bằng ngôn ngữ người dùng chọn (E03-REQ-02).

## Decision drivers
1. Mỗi câu giải thích truy được về một nguồn cụ thể (INV-8).
2. Hợp pháp khi chép.
3. Không phụ thuộc mạng lúc chạy; test được.
4. Công sức xây trong 16 ngày.

## Options considered
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| **A. Chép đoạn tóm tắt do NLM soạn vào repo** | Cố định, test được, không gọi mạng lúc chạy; ghi nguồn từng đoạn | Phải chép tay khoảng 15–30 đoạn; nội dung có thể cũ dần |
| B. Truy vấn MedlinePlus Connect lúc chạy | Luôn mới; phủ nhiều chỉ số | Phụ thuộc mạng; kết quả đổi theo thời gian, khó đo; thêm một bên nhận tên Mục |
| C. Để mô hình tự giải thích, chỉ gắn link | Không tốn công xây | Trái INV-8: câu chữ không truy được về nguồn |

## Decision
Chúng ta sẽ **chép đoạn tóm tắt do NLM soạn trên MedlinePlus vào repo** làm Kho nguồn, cho các chỉ số trong Bảng ngưỡng và các Mục có trong Bộ phiếu mẫu.

- Mỗi đoạn ghi: mã đoạn, chỉ số, tên gọi khác (để khớp tên Mục), đoạn chữ gốc tiếng Anh, URL, ngày chép, căn cứ được dùng lại (trang do NLM soạn), dòng ghi nguồn "Courtesy of MedlinePlus from the National Library of Medicine".
- Trước khi chép, kiểm trang đó do NLM soạn. Không chép nội dung A.D.A.M., chuyên khảo thuốc hay nội dung có ghi bản quyền.
- **Code khớp Mục với mã đoạn, không phải mô hình.** Máy chủ gắn URL nguồn theo mã đoạn. NẾU tên Mục khớp nhiều đoạn hoặc không khớp đoạn nào, THÌ coi như không có nguồn.
- Bộ giải thích dịch và viết lại bằng lời thường theo ngôn ngữ đã chọn, chỉ từ đoạn đó. Phần "so với phiếu" do code dựng từ giá trị, đơn vị và khoảng in trên phiếu (INV-7, ADR 0005).
- Mục không có nguồn: vẫn hiện trong bảng và vẫn có Mức an toàn, kèm câu "Chưa có nguồn đã kiểm cho chỉ số này, hãy hỏi bác sĩ" lấy từ bảng ngôn ngữ (INV-12). Không gọi Bộ giải thích cho Mục đó.
- Không gọi MedlinePlus lúc chạy.

Lý do: A là lựa chọn duy nhất vừa giữ INV-8 vừa cho số đo lặp lại được.

## Consequences
- Dễ hơn: test Bộ giải thích với đầu vào cố định; không có lỗi mạng ở phần nguồn.
- Khó hơn: phiếu thật có Mục ngoài Kho nguồn sẽ thấy nhiều dòng "chưa có nguồn". Phạm vi giải thích giới hạn ở danh sách đã chép.
- Bản dịch do mô hình làm có thể lệch ý đoạn gốc; promptfoo và bộ kiểm "không chẩn đoán" phải chạy trên cả 5 ngôn ngữ.
- Việc kéo theo: liên kết nguồn có thể chết; kiểm toàn bộ URL trước khi nộp. Khớp tên Mục với đoạn nguồn (tên gọi khác, tiếng Việt, Nhật, Trung) cần bảng tên gọi khác, thiết kế ở bước 7.

## Confirmation
- Test: mỗi Lời giải thích có URL đúng mã đoạn của Mục đó; Mục ngoài Kho nguồn và Mục có tên trùng nhiều đoạn không có Lời giải thích.
- promptfoo: Lời giải thích không thêm ý ngoài đoạn gốc, trên cả 5 ngôn ngữ.
- Trước khi nộp: script kiểm mọi URL trong Kho nguồn trả về 200, và mỗi đoạn có ghi căn cứ được dùng lại.

## Links
- `03-prd.md` OQ-8, INV-8; `03-prd-epics.md` E03-REQ-02, 04, 05.
- MedlinePlus, dùng lại nội dung: https://medlineplus.gov/about/using/usingcontent/
