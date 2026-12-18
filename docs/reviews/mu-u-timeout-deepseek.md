# DeepSeek review — mu-u-timeout

Model: deepseek-reasoner. Diff so với: main. 17 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 31402 (cache 640), ra 27788. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 80] docs/design/01-architecture.md:37** — Nới timeout 40/45 s vi phạm OKR-4 ≤ 30 s
   - Kịch bản: Phiếu tiếng Nhật chậm (eval/known-limits ghi ja-03 ~25 s, ja-05 lỗi) có thể khiến người dùng chờ tới ~40 s ở máy chủ và 45 s ở giao diện, vượt ngưỡng OKR-4 passable ≤ 30 s ghi ngay trong cùng bảng; cột 'Thiết kế này giữ bằng' nay tự mâu thuẫn với cột OKR và câu chữ giao diện 'dưới 40 giây' cũng vượt mục tiêu.
   - Sửa: Hoặc giữ timeout ≤ 30 s và xử lý riêng ca chậm, hoặc cập nhật OKR-4 (và tài liệu/ADR liên quan) theo mức 40/45 s mới.

## Cần kiểm tra ngoài diff

- lib/safety có normalizeUnit thực sự coi 'u' ≡ 'µ' ≡ 'μ' không (diff chỉ thêm test tests/safety/items.test.ts mà không sửa lib/safety)?
- data/thresholds.json có khai báo đơn vị 'K/uL' cho WBC để test 'WBC 7 K/uL ... normal' không bị rơi vào 'không xác định' không?
- Các route và lib/server/conclusion.ts, lib/client/explain (và test cũ) có còn hard-code timeout 25/30 s hoặc maxDuration < 45 s, hoặc ADR 0001 chưa cập nhật timeout 40/45 s không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | docs/design/01-architecture.md:37 Nới timeout 40/45 s vi phạm OKR-4 ≤ 30 s | Sai (hiểu nhầm) | OKR-4 là mục tiêu thời gian thường gặp (trung vị 2,8 s trên 10 phiếu), còn 40 s là trần chờ; nâng trần không đổi số đo. Đã ghi rõ 'trần' trong bảng |
| K1 | lib/safety có normalizeUnit thực sự coi 'u' ≡ 'µ' ≡ 'μ' không (diff chỉ thêm test tests/safety/items.test.ts mà không sửa lib/safety)? | Đúng, đã có sẵn | `normalizeUnit` đã đổi µ và μ thành u từ trước (lib/safety/normalize.ts:25); lát này chỉ thêm test khoá hành vi, gồm ca nguy hiểm tiểu cầu 15 và WBC 0,5 |
| K2 | data/thresholds.json có khai báo đơn vị 'K/uL' cho WBC để test 'WBC 7 K/uL ... normal' không bị rơi vào 'không xác định' không? | Không đúng | Bảng ngưỡng có `K/µL` cho WBC; test 'WBC 7 K/uL' ra `normal` nên không rơi vào unknown |
| K3 | Các route và lib/server/conclusion.ts, lib/client/explain (và test cũ) có còn hard-code timeout 25/30 s hoặc maxDuration < 45 s, hoặc ADR 0001 chưa cập nhật timeout 40/45 s không? | Đúng một phần | grep lib và app không còn 25/30 s cứng; `maxDuration = 60` giữ nguyên; ADR 0001 có nêu 25/30 s nên đã sửa thành 40/45 s |
