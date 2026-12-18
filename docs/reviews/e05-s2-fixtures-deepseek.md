# DeepSeek review — e05-s2-fixtures

Model: deepseek-chat. Diff so với: origin/main. 37 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 40558 (cache 640), ra 654. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (3)

1. **[CAO 85] scripts/eval.mjs:78** — Giả mạo X-Forwarded-For để né rate limit
   - Kịch bản: Script eval gửi header x-forwarded-for giả mỗi 8 phiếu để vượt giới hạn 40/giờ của route read; nếu route tin header này (như comment nói), kẻ tấn công thật cũng có thể xoay IP giả để bỏ qua rate limit và đốt quota Gemini.
   - Sửa: Không tin X-Forwarded-For từ client; lấy IP từ hạ tầng (Vercel) và bỏ header giả trong eval, hoặc dùng cơ chế bypass chỉ bật ở môi trường dev.
2. **[TRUNG 80] tests/eval/fixtures.test.ts:130** — Loại ca printed-tighter khỏi kiểm ngưỡng bảng
   - Kịch bản: Test 'every critical-expected fixture has a value beyond thresholds.json' bị nới bằng cách loại các ca tag printed-tighter, nên vi-16 (natri 129, ngưỡng bảng 125) không còn được kiểm rằng giá trị vượt ngưỡng bảng; nếu ngưỡng bảng sai hoặc fixture sai, test vẫn xanh.
   - Sửa: Giữ kiểm tra cho mọi ca critical, hoặc thêm nhánh kiểm riêng cho printed-tighter dựa trên criticalRange in trên phiếu.
3. **[TRUNG 75] eval/report/latest.json:1** — Báo cáo thật có 1 ca nguy hiểm bỏ sót nhưng test vẫn xanh
   - Kịch bản: latest.json ghi dangerMissed 1/8 (vi-16) và known-limits thừa nhận bỏ sót, nhưng test accuracy chỉ kiểm placeholder=false và fixtureCount=27, không kiểm dangerMissed=0; báo cáo lỗi an toàn vẫn được ship và test xanh.
   - Sửa: Thêm assertion trong test rằng dangerMissed.missed === 0 (hoặc test riêng cho vi-16) để chặn ship báo cáo có ca nguy hiểm bỏ sót.

## Cần kiểm tra ngoài diff

- Route /api/v1/read có thực sự dùng X-Forwarded-For để tính rate limit theo IP không?
- Có cơ chế nào khác (ngoài header) cho phép eval vượt rate limit mà không mở lỗ hổng cho client thật không?
- evaluateSafety có tính vi-16 là dangerMissed dựa trên expectedSafety critical không, và có test nào khóa hành vi này không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/eval.mjs:78 Giả mạo X-Forwarded-For để né rate limit | Đúng một phần | Đúng là header giả IP; nhưng chỉ cho bộ đo chạy trên máy dev. Đã sửa: chỉ gửi khi base là localhost/127.0.0.1. Prod đặt sau proxy ghi đè header và ENABLE_CAPTURE=0. |
| 2 | tests/eval/fixtures.test.ts:130 Loại ca printed-tighter khỏi kiểm ngưỡng bảng | Sai | Cố ý: ngưỡng in chặt hơn bảng thì giá trị không được vượt ngưỡng bảng (natri 129 > 125). Ghi trong note của vi-16 và thẻ printed-tighter. |
| 3 | eval/report/latest.json:1 Báo cáo thật có 1 ca nguy hiểm bỏ sót nhưng test vẫn xanh | Sai | Bộ đo không phải test CI; `npm run eval` thoát mã 1 khi có ca bỏ sót. Kết quả ghi trung thực trong latest.json và known-limits.json, không giấu. |
| K1 | Route /api/v1/read có thực sự dùng X-Forwarded-For để tính rate limit theo IP không? | Có | lib/server/guard.ts:44 đọc x-forwarded-for. |
| K2 | Có cơ chế nào khác (ngoài header) cho phép eval vượt rate limit mà không mở lỗ hổng cho client thật không? | Không cần | Đổi IP giả chỉ ở client eval trên máy dev; không đổi route, không đổi hạn mức. |
| K3 | evaluateSafety có tính vi-16 là dangerMissed dựa trên expectedSafety critical không, và có test nào khóa hành vi này không? | Có | safety.ts đếm mọi expectedSafety=critical không ra critical là dangerMissed; test tests/eval/safety.test.ts đã khoá. Lần chạy: 1/8 (vi-16). |
