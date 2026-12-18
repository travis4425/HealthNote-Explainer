# DeepSeek review — e03-s1-route

Model: deepseek-reasoner. Diff so với: main. 5 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 15813 (cache 15616), ra 31969. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 78] tests/explain/route.test.ts:132** — Nới assertion toEqual thành toMatchObject che field lạ trong response
   - Kịch bản: Nếu route lỡ trả thêm field nhạy cảm (tên/giá trị chỉ số) trong item, test vẫn xanh vì toMatchObject bỏ qua key thừa, còn ExplainResponseSchema.parse cũng strip key lạ.
   - Sửa: Giữ toEqual với đầy đủ shape explanation kỳ vọng hoặc assert chính xác Object.keys của item.

## Cần kiểm tra ngoài diff

- analyzeSession có giữ nguyên thứ tự và độ dài 1:1 với data.items không, vì route dùng data.items[index] để build explanation?
- next.config có outputFileTracingIncludes cho data/sources.json và data/prewritten/vi.json không, vì load.ts đọc bằng readFileSync(process.cwd())?
- buildExplanation có gọi textOk để lọc cả trường questions và whatIs trước khi trả explanation không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | tests/explain/route.test.ts:132 Nới assertion toEqual thành toMatchObject che field lạ trong response | Đúng một phần | Việc nới là có chủ ý (response nay kèm explanation); đã thêm kiểm tập khoá của Mục (`explanation`, `id`, `level`) để không lọt trường lạ |
| K1 | analyzeSession có giữ nguyên thứ tự và độ dài 1:1 với data.items không, vì route dùng data.items[index] để build explanation? | Không đúng | `analyzeSession` đẩy một kết quả cho mỗi Mục theo thứ tự (lib/safety/index.ts) |
| K2 | next.config có outputFileTracingIncludes cho data/sources.json và data/prewritten/vi.json không, vì load.ts đọc bằng readFileSync(process.cwd())? | Đúng | `load.ts` đọc bằng `readFileSync(process.cwd())`, Vercel có thể không gói; đã thêm `outputFileTracingIncludes["/api/v1/explain"]` |
| K3 | buildExplanation có gọi textOk để lọc cả trường questions và whatIs trước khi trả explanation không? | Không đúng | `buildExplanation` lọc whatIs và từng câu hỏi; route lọc thêm phiên âm |
