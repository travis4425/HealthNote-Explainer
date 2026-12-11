# DeepSeek review — e02-s1

Model: deepseek-reasoner. Diff so với: main. 9 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 16283 (cache 512), ra 36631. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 76] lib/safety/normalize.ts:26** — Đơn vị "10^9/L" không khớp "×10⁹/L", bỏ kiểm ngưỡng tiểu cầu/WBC
   - Kịch bản: Phiếu ghi tiểu cầu "15 10^9/L" (hoặc "10⁹/L"): normalizeUnit cho "10^9/l", khác alias "×10⁹/l" trong bảng nên lookupThreshold trả unit_not_in_table và KHÔNG so ngưỡng 20–1000 — giảm tiểu cầu nặng không bị cảnh báo.
   - Sửa: Chuẩn hoá luôn bỏ (hoặc coi là tuỳ chọn) dấu ×/x/* đứng trước "10" và thêm alias "10^9/L","10⁹/L" để "10^9/l" và "×10^9/l" quy về cùng chuỗi.

## Cần kiểm tra ngoài diff

- Khi lookupThreshold trả name_not_in_table/unit_not_in_table, UI có hiển thị rõ 'chưa kiểm ngưỡng an toàn' hay có thể khiến chỉ số nguy hiểm trông bình thường?
- Dự án dùng zod phiên bản mấy — z.url() chỉ có ở zod v4, nếu là v3 thì phải dùng z.string().url()?
- Ngưỡng calci (1,75–2,86 mmol/L) và việc thiếu 'high' cho phosphorus đã được đối chiếu đúng với nguồn critical-value đã trích chưa?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/safety/normalize.ts:26 Đơn vị "10^9/L" không khớp "×10⁹/L", bỏ kiểm ngưỡng tiểu cầu/WBC | Đúng | "10^9/L" (không có ×) là cách in thường gặp; đã thêm đồng nghĩa vào dòng tiểu cầu và bạch cầu, thêm test. |
| K1 | Khi lookupThreshold trả name_not_in_table/unit_not_in_table, UI có hiển thị rõ 'chưa kiểm ngưỡng an toàn' hay có thể khiến chỉ số nguy hiểm trông bình thường? | Hoãn | Việc của E02-S2 (bộ xếp mức): tên hoặc đơn vị không khớp thì "không xác định", không "bình thường". |
| K2 | Dự án dùng zod phiên bản mấy — z.url() chỉ có ở zod v4, nếu là v3 thì phải dùng z.string().url()? | Sai | zod ^4.6.7 trong package.json. |
| K3 | Ngưỡng calci (1,75–2,86 mmol/L) và việc thiếu 'high' cho phosphorus đã được đối chiếu đúng với nguồn critical-value đã trích chưa? | Đúng | Chép đúng 04-thresholds mục 3 (calci 1,75 / 2,86; phospho không có ngưỡng cao, ghi chú 2); test so từng dòng. |
