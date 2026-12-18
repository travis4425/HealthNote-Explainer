# DeepSeek review — e02-s4-do-an-toan

Model: deepseek-reasoner. Diff so với: main. 6 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 8885 (cache 640), ra 11385. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 75] scripts/check-safety-change.mjs:81** — Git rename ẩn file an toàn khỏi bước kiểm
   - Kịch bản: `git diff --name-only` với rename detection mặc định chỉ in đường dẫn mới. Nếu PR đổi tên `data/thresholds.json` → `data/thresholds2.json` rồi sửa nội dung, `changedFiles` chỉ có đường dẫn mới (không nằm trong PROTECTED_FILES) nên guard báo OK dù ngưỡng đã đổi mà không có test.
   - Sửa: Dùng `git diff --name-status` để xử lý cả path cũ/mới khi `R`, hoặc thêm `--no-renames` để bắt cả file bị xoá.

## Cần kiểm tra ngoài diff

- Repo có file/thư mục an toàn nào khác (vd. `lib/safety.ts`, file `data/*.json` khác) ngoài 3 file trong PROTECTED_FILES và tiền tố `lib/safety/` không?
- Các test an toàn hiện có luôn nằm dưới `tests/safety/` phải không, hay còn ở nơi khác (vd. `tests/safety.test.ts`, `lib/safety/__tests__`) khiến guard đỏ/nhầm?
- Nhánh `main` có cấm push trực tiếp không, vì bước kiểm chỉ chạy khi `github.event_name == 'pull_request'` nên push thẳng lên `main` sẽ bỏ qua guard?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | scripts/check-safety-change.mjs:81 Git rename ẩn file an toàn khỏi bước kiểm | Đúng | Đổi tên có thể chỉ hiện tên mới; thêm `--no-renames` để cả tên cũ và mới đều vào danh sách |
| K1 | Repo có file/thư mục an toàn nào khác (vd. `lib/safety.ts`, file `data/*.json` khác) ngoài 3 file trong PROTECTED_FILES và tiền tố `lib/safety/` không? | Không đúng | Dữ liệu an toàn chỉ là `data/thresholds.json`, `severe-keywords.json`, `cues.json` và `lib/safety/**`; `sources.json` và `prewritten` có bộ test riêng ở tests/explain |
| K2 | Các test an toàn hiện có luôn nằm dưới `tests/safety/` phải không, hay còn ở nơi khác (vd. `tests/safety.test.ts`, `lib/safety/__tests__`) khiến guard đỏ/nhầm? | Không đúng | Test an toàn đều ở `tests/safety/` (đã liệt kê thư mục tests) |
| K3 | Nhánh `main` có cấm push trực tiếp không, vì bước kiểm chỉ chạy khi `github.event_name == 'pull_request'` nên push thẳng lên `main` sẽ bỏ qua guard? | Đúng, chấp nhận | Nhánh `main` chưa bật bảo vệ (API báo 'Branch not protected'); luật dự án cấm push thẳng và Travis merge qua PR, nên guard chạy ở PR là đủ cho dự án này. Ghi trong PR |
