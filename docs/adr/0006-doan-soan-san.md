---
title: "ADR 0006: Lời giải thích ghép từ Đoạn soạn sẵn, AI lúc chạy chỉ đọc ảnh và Kết luận chữ"
template: decision-record
status: accepted
created: 2026-12-10
updated: 2026-12-10
---

# ADR 0006: Lời giải thích ghép từ Đoạn soạn sẵn, AI lúc chạy chỉ đọc ảnh và Kết luận chữ

## Status
accepted. Travis quyết ngày 10/12/2026 (bước 4, vòng 2). Thay một phần ADR 0002 (vai trò Bộ giải thích lúc chạy) và ADR 0005 (nơi chạy Bộ lọc đầu ra).

## Context
- Sau ADR 0004 và 0005: Mục ngoài Kho nguồn không có Lời giải thích, và ô "so với phiếu" cùng ô "nguồn" do code dựng. Phần mô hình còn viết lúc chạy chỉ là "là gì", "câu hỏi cho bác sĩ", "phiên âm" cho khoảng 15 chỉ số trong Kho nguồn.
- Phần đó chỉ phụ thuộc chỉ số, hướng (cao, thấp, trong khoảng) và ngôn ngữ, không phụ thuộc người dùng.
- OKR-3 yêu cầu 0 vi phạm "không chẩn đoán". promptfoo lúc chạy chỉ đo trên bộ câu kiểm, không trên mọi câu người dùng thấy.
- Kết luận chữ khác nhau theo từng phiếu nên không soạn sẵn được (E03-REQ-14).

## Decision drivers
1. Chứng minh được 0 vi phạm trên toàn bộ nội dung giải thích chỉ số (OKR-3, INV-3).
2. Chi phí và thời gian mỗi phiếu (OKR-4, OKR-5).
3. Trung thực với người chấm về vai trò của AI.

## Options considered
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| A. Mô hình viết lúc chạy (ADR 0002, 0005 ban đầu) | Không phải soạn trước | Chỉ đo được trên mẫu; tốn một lời gọi mỗi phiếu |
| **B. Đoạn soạn sẵn cho các chỉ số trong Kho nguồn** | Kiểm 100% nội dung trước khi phát hành; rẻ, nhanh; không cần chia lô | Khoảng 15 chỉ số × 3 hướng × 5 ngôn ngữ cần sinh và soát; bản zh, es, ja chưa có người bản ngữ đọc |
| C. Người viết tay | Kiểm soát cao nhất | Không kịp hạn; Travis không đọc được zh, ja |

## Decision
Chúng ta sẽ **ghép Lời giải thích từ Đoạn soạn sẵn** cho các chỉ số trong Kho nguồn, và chỉ gọi mô hình lúc chạy để đọc Ảnh phiếu và viết lại Kết luận chữ.

- **Phạm vi:** chỉ các chỉ số có đoạn trong Kho nguồn (khoảng 15). Mỗi chỉ số × hướng × ngôn ngữ có các ô "là gì", "câu hỏi cho bác sĩ", "phiên âm", gắn mã đoạn Kho nguồn (INV-8).
- **Sinh:** một mô hình Gemini sinh nội dung lúc xây, chỉ từ đoạn Kho nguồn tương ứng. Tệp nội dung ghi tên mô hình và ngày sinh. Người không tự viết thêm ý.
- **Kiểm trước khi phát hành:** Bộ lọc đầu ra chạy trên **toàn bộ** Đoạn soạn sẵn mỗi PR (không cần khoá). promptfoo chạy trên toàn bộ Đoạn soạn sẵn khi tệp nội dung hoặc Kho nguồn đổi (ADR 0001).
- **Lúc chạy, thứ tự cố định:**
  1. Máy chủ tự kiểm an toàn toàn Phiên trên bảng đã dò (ADR 0001, E02-REQ-14). Phiên "nguy hiểm": không trả Lời giải thích nào, 0 lời gọi mô hình.
  2. Mỗi Mục: tra mã đoạn bằng tên Mục đã dò (ADR 0004). Khớp đúng một đoạn và Mức an toàn là "bình thường" hoặc "lệch": ghép Đoạn soạn sẵn theo hướng, cùng ô "so với phiếu" và "nguồn" do code dựng. Không khớp hoặc khớp nhiều đoạn: câu "chưa có nguồn" (E03-REQ-05). Mức "không xác định": câu hướng hỏi bác sĩ (E03-REQ-10), không ép vào một hướng.
  3. Kết luận chữ: câu có Cụm phủ định (E02-REQ-22) hiện nguyên văn kèm "hãy hỏi bác sĩ về câu này", không gửi mô hình. Chỉ phần Kết luận chữ không có Từ khoá nặng mới được gửi Gemini để viết lại, theo khuôn JSON một ô `kết luận chữ`.
  4. Kết quả viết lại qua Bộ lọc đầu ra (ADR 0005). Sai khuôn, quá hạn hoặc khớp bộ lọc: thay bằng câu dự phòng từ bảng ngôn ngữ; văn bản bị chặn không tới Giao diện, TTS hay bản xuất.
- **Bài nộp nói rõ:** AI đọc ảnh và Kết luận chữ lúc chạy; phần giải thích chỉ số là nội dung AI sinh sẵn và đã qua kiểm.

Lý do: B biến "0 vi phạm" từ một con số trên mẫu thành một thuộc tính kiểm được trên mọi câu giải thích chỉ số, đúng điểm khác của dự án.

## Consequences
- Dễ hơn: Bộ giải thích lúc chạy gần như chỉ là tra bảng; không chia lô cho phiếu nhiều Mục; chi phí mỗi phiếu giảm còn phần đọc ảnh và Kết luận chữ.
- Khó hơn: thêm chỉ số mới phải chép đoạn Kho nguồn, sinh và kiểm lại nội dung. Lời giải thích không cá nhân hoá ngoài ô "so với phiếu".
- So sánh Flash-Lite của ADR 0002 giờ áp cho phần viết lại Kết luận chữ; ADR 0002 vẫn giữ mô hình đọc ảnh.
- Tệp nội dung là logic an toàn theo nghĩa rộng: mọi thay đổi phải qua Bộ lọc đầu ra, promptfoo và review sâu.
- Bản zh, es, ja chưa có người bản ngữ rà (NFR-7).
- Chi phí: luồng mới chỉ có lời gọi đọc ảnh (mỗi trang một lần) và lời gọi viết lại Kết luận chữ. Trần ngày của NFR-5 tính lại theo token thật của hai lời gọi này, gồm thử lại; Cloud TTS cũng đặt hạn mức request mỗi ngày riêng.

## Confirmation
- CI mọi PR: Bộ lọc đầu ra chạy trên toàn bộ tệp nội dung, 0 khớp; mỗi đoạn có mã đoạn Kho nguồn hợp lệ; đủ 3 hướng × 5 ngôn ngữ cho mỗi chỉ số.
- promptfoo trên toàn bộ Đoạn soạn sẵn: 0 vi phạm INV-3 và không thêm ý ngoài đoạn gốc, trên 5 ngôn ngữ. Trang "Về độ chính xác" báo số này **riêng** với số của nhánh viết lại Kết luận chữ.
- promptfoo cho nhánh viết lại Kết luận chữ: ≥ 30 ca (E03-REQ-15), gồm phiếu có câu chỉ thị cho AI (E03-REQ-16).
- Test, cả 5 ngôn ngữ: Phiên "nguy hiểm" không nhận Lời giải thích và có 0 lời gọi mô hình; câu có Cụm phủ định không gửi mô hình; câu có cả Cụm phủ định và Cụm chưa loại trừ ra "nguy hiểm"; Mục khớp nhiều đoạn ra câu "chưa có nguồn"; đầu ra viết lại bị chặn không tới TTS hay bản xuất.
- Kế thừa test log, URL, `no-store` của ADR 0001 cho route giải thích mới.

## Links
- ADR 0001, 0002, 0004, 0005.
- `03-prd.md` OKR-3, OKR-5, INV-3, INV-8; `03-prd-epics.md` E03-REQ-01, 04, 05, 14.
