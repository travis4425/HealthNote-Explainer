# DeepSeek review — nguong-nghi-ngo

Model: deepseek-reasoner. Diff so với: HEAD~1. 4 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 31189 (cache 512), ra 28875. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[CAO 72] docs/design/05-critical-keywords.md:38** — Cụm nghi ngờ bị phủ định bởi cụm phủ định của mục khác trong mệnh đề
   - Kịch bản: Câu "Nghi ngờ ác tính, hạch nách âm tính": theo 2a, cụm phủ định `after` "âm tính" đứng sau trong cùng mệnh đề làm cụm nghi ngờ "nghi ngờ" hết hiệu lực, đồng thời phạm vi phủ định lùi của "âm tính" (không dừng ở dấu phẩy vì sau nó là "hạch", không phải Cụm mở nhận định) phủ luôn "ác tính" → Phiên KHÔNG "nguy hiểm". Trước thay đổi này cụm chưa loại trừ luôn thắng nên câu trên ra "nguy hiểm" — đây là hồi quy bỏ sót nguy hiểm.
   - Sửa: Định nghĩa "bị phủ định" theo đúng phạm vi ở bước 6 và bắt buộc cụm phủ định `after` không được vượt dấu phẩy (hoặc giới hạn ≤3 từ) để phủ cụm nghi ngờ.

## Cần kiểm tra ngoài diff

- E02-REQ-07 và E02-REQ-23 trong 03-prd-epics.md (chỉ ở máy Travis) đã được sửa theo AD-5 bước 1a và 05 mục 2a chưa?
- cues.json đã tách unresolvedSuspicion khỏi unresolvedDouble và lib/safety/conclusion.ts đã áp ngoại lệ 2a đúng cho từng loại chưa?
- Bộ phiếu mẫu hiện có phiếu nào đổi từ "lệch" sang "nguy hiểm" do quy tắc lấy ngưỡng chặt hơn chưa được rà lại và ghi chú?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | 05 §2a: cụm nghi ngờ bị coi là "bị phủ định" bởi Cụm phủ định của vế khác trong mệnh đề | Đúng | "Nghi ngờ ác tính, hạch nách âm tính" bị bỏ sót: cụm `after` phủ ngược qua dấu phẩy. Lỗi cùng loại Claude tìm thêm: "Không thấy hạch, nghi ngờ ác tính" (cụm mở "nghi" chồng lên "nghi ngờ" nên bị bỏ qua, phạm vi đi tiếp). Sửa: 2a dùng đúng định nghĩa phạm vi ở bước 6; cụm `after` dừng ở mọi dấu phẩy; cụm `before` dừng ở dấu phẩy theo sau bởi Cụm mở nhận định hoặc Cụm chưa loại trừ; thêm 5 test |
| K1 | E02-REQ-07, E02-REQ-23 trong PRD đã sửa chưa | Đúng, đã làm | Đã sửa ở bản PRD trên máy cùng lúc với commit này |
| K2 | `cues.json` tách hai loại và code áp 2a | Chưa có code | Code làm ở bước 9 (E02); test ở 05 mục 5 là điều kiện nhận |
| K3 | Phiếu mẫu đổi mức do ngưỡng chặt hơn | Chưa có phiếu mẫu | 04 mục 7 yêu cầu ghi riêng ca nằm giữa hai ngưỡng |