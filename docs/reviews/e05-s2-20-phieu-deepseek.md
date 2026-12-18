# DeepSeek review — e05-s2-20-phieu

Model: deepseek-chat. Diff so với: main. 38 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 34271 (cache 640), ra 169. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- data/thresholds.json có chứa tên tiếng Nhật (血糖値, カリウム) và đơn vị mEq/L khớp với các fixture ja-* không, để test critical-expected thực sự pass?
- lib/server/samples.ts (isSampleId/loadSample) có dùng SAMPLE_IDS mới và có prerecorded .read.json cho en-*/ja-* không, hay loadSample sẽ ném lỗi khi chọn phiếu mẫu mới?
- Các file fixtures/en-*.png và ja-*.png có thực sự được commit (không phải LFS/placeholder) và khớp với answer.json không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | data/thresholds.json có chứa tên tiếng Nhật (血糖値, カリウム) và đơn vị mEq/L khớp với các fixture ja-* không, để test critical-expected thực sự pass? | Không đúng | Test fixtures kiểm từng ca nguy hiểm vượt ngưỡng trong `data/thresholds.json` theo tên và đơn vị; test pass |
| K2 | lib/server/samples.ts (isSampleId/loadSample) có dùng SAMPLE_IDS mới và có prerecorded .read.json cho en-*/ja-* không, hay loadSample sẽ ném lỗi khi chọn phiếu mẫu mới? | Không đúng | `loadSample` rơi về answer.json khi thiếu `.read.json`; 10 phiếu mới đã có `.read.json` thật |
| K3 | Các file fixtures/en-*.png và ja-*.png có thực sự được commit (không phải LFS/placeholder) và khớp với answer.json không? | Không đúng | Đã mở và xem ja-02, en-05; PNG là tệp thật, 20 tệp |
