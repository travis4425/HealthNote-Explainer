# DeepSeek review — ui-v2-fix

Model: deepseek-chat. Diff so với: origin/main. 14 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 21840 (cache 640), ra 445. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (2)

1. **[TRUNG 80] app/_components/range-scale.ts:17** — Thang một phía bỏ qua giá trị âm, dot âm ngoài 0..100
   - Kịch bản: Với khoảng "< 5" và giá trị âm (vd -1), lo=0, hi=6.25 nên dot = -16% — chấm vẽ ra ngoài thanh, lệch trái.
   - Sửa: Khi một phía, đặt lo = Math.min(0, val) (hoặc Math.min(edge, val)) thay vì cố định 0.
2. **[TRUNG 75] app/_components/ExplainScreen.tsx:136** — Giá trị hiển thị không còn dùng valueUnit đã ghép
   - Kịch bản: Trước đây hiển thị valueUnit = [it.value, it.unit].join(' '); nay render {it.value}{it.unit && ...}. Nếu it.value rỗng hoặc it.unit có khoảng trắng đầu, hiển thị khác và x.compare vẫn dùng valueUnit cũ → không nhất quán.
   - Sửa: Giữ một nguồn duy nhất: dùng valueUnit cho cả hiển thị và x.compare, hoặc bỏ valueUnit.

## Cần kiểm tra ngoài diff

- CAPTURE_ENABLED (NEXT_PUBLIC_ENABLE_CAPTURE) có thực sự chặn đường gửi ảnh ở ShootScreen/submitRead không, hay chỉ đổi chữ quyền riêng tư?
- TARGET mới (95%/15s/2 cent) có khớp bảng OKR trong docs/design/01-architecture.md không?
- parseRange có thể trả low/high âm cho khoảng một phía không (ảnh hưởng finding range-scale)?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | app/_components/range-scale.ts:17 Thang một phía bỏ qua giá trị âm, dot âm ngoài 0..100 | Đúng | Giá trị âm làm chấm ra ngoài 0..100. Đã kẹp vị trí trong rangeScale và thêm test. |
| 2 | app/_components/ExplainScreen.tsx:136 Giá trị hiển thị không còn dùng valueUnit đã ghép | Sai | Chỉ đổi cách vẽ: giá trị lớn, đơn vị nhỏ; chữ vẫn là giá trị + đơn vị đúng như in, và aria-label của thanh vẫn dùng valueText đầy đủ. |
| K1 | CAPTURE_ENABLED (NEXT_PUBLIC_ENABLE_CAPTURE) có thực sự chặn đường gửi ảnh ở ShootScreen/submitRead không, hay chỉ đổi chữ quyền riêng tư? | Đúng | CAPTURE_ENABLED chỉ đổi chữ; chặn thật ở máy chủ (ENABLE_CAPTURE kèm VERCEL_ENV, lib/server/env). Sai lệch hai cờ chỉ làm chữ nói quá thận trọng, không mở đường gửi ảnh. |
| K2 | TARGET mới (95%/15s/2 cent) có khớp bảng OKR trong docs/design/01-architecture.md không? | Đúng | 95%, 15 s, 2 cent là cột Good của bảng OKR (docs/design/01-architecture.md, dòng 34, 37, 38). |
| K3 | parseRange có thể trả low/high âm cho khoảng một phía không (ảnh hưởng finding range-scale)? | Đúng | Khoảng một phía có thể âm về lý thuyết; đã kẹp. |
